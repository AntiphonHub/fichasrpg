import { Elysia, fileType } from "elysia";
import { z } from "zod";
import { AuthError, type AuthService } from "../auth/auth.service";
import { onboardingSchema } from "../auth/auth.schema";
import { inviteCodeSchema } from "./mesa-invite-code";
import { type MesaSheetsService, sheetInputSchema } from "./mesa-sheets.service";
import { createMesaSchema, idSchema, listMesasSchema, updateSettingsSchema, updateSystemSchema } from "./mesas.schema";
import type { MesasRecruitmentService } from "./mesas-recruitment.service";
import { MesaError, type MesasService } from "./mesas.service";

const multipartMesaSchema = z.strictObject({ mesa: z.string(), coverImage: z.file().optional() });
const coverMaxBytes = 5 * 1024 * 1024;
const pagination = listMesasSchema.pick({ limit: true, cursor: true });
const targetUid = z.string().regex(/^[a-zA-Z0-9][a-zA-Z0-9_-]{0,127}$/);
const playerPagination = pagination.extend({ cursor: targetUid.optional() });
const inviteInput = z.strictObject({ username: z.string().trim().transform((value) => value.replace(/^@/, "")).pipe(onboardingSchema.shape.username) });
const inviteDecision = z.strictObject({ decision: z.enum(["accept", "decline"]) });
const joinDecision = z.strictObject({ decision: z.enum(["approve", "reject"]) });

async function readMultipart(request: Request, contentType: string) {
  const maxBytes = coverMaxBytes + 1024 * 1024;
  const tooLarge = () => new MesaError(413, "COVER_TOO_LARGE", "A capa deve ter até 5 MiB.");
  if (Number(request.headers.get("content-length")) > maxBytes) throw tooLarge();
  const reader = request.body?.getReader();
  if (!reader) throw new MesaError(400, "INVALID_INPUT", "Envie os dados da mesa no formulário.");
  const chunks: BlobPart[] = [];
  let size = 0;
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > maxBytes) {
        void reader.cancel().catch(() => {});
        throw tooLarge();
      }
      chunks.push(value);
    }
    return await new Response(new Blob(chunks), { headers: { "content-type": contentType } }).formData();
  } catch (error) {
    if (error instanceof MesaError) throw error;
    throw new MesaError(400, "INVALID_INPUT", "Envie um formulário válido.");
  } finally {
    reader.releaseLock();
  }
}

async function parseCreateBody(request: Request) {
  const contentType = request.headers.get("content-type") ?? "";
  if (contentType.split(";", 1)[0].trim().toLowerCase() !== "multipart/form-data") {
    const payload = await request.json().catch(() => {
      throw new MesaError(400, "INVALID_INPUT", "Envie os dados da mesa como JSON válido.");
    });
    return { input: createMesaSchema.parse(payload) };
  }

  const form = await readMultipart(request, contentType);
  if (form.getAll("mesa").length !== 1 || form.getAll("coverImage").length > 1) {
    throw new MesaError(400, "INVALID_INPUT", "Envie os dados de uma mesa e até uma capa.");
  }
  const { mesa, coverImage } = multipartMesaSchema.parse(Object.fromEntries(form));
  let payload: unknown;
  try {
    payload = JSON.parse(mesa);
  } catch {
    throw new MesaError(400, "INVALID_INPUT", "Envie os dados da mesa como JSON válido.");
  }
  const input = createMesaSchema.parse(payload);
  if (coverImage) {
    if (coverImage.size > coverMaxBytes) throw new MesaError(413, "COVER_TOO_LARGE", "A capa deve ter até 5 MiB.");
    const type = coverImage.type;
    const validType = (type === "image/png" || type === "image/jpeg" || type === "image/webp")
      && await fileType(coverImage, [type]).catch(() => false);
    if (!validType) throw new MesaError(400, "INVALID_COVER_IMAGE", "Envie uma capa PNG, JPEG ou WebP válida.");
  }
  return { input, coverImage };
}

export function mesasController(auth: AuthService, service: MesasService, recruitment: MesasRecruitmentService, sheets: MesaSheetsService) {
  return new Elysia({ prefix: "/mesas" })
    .onRequest(({ set }) => { set.headers["cache-control"] = "no-store"; })
    .onError(({ error, code, status }) => {
      if (error instanceof AuthError || error instanceof MesaError) {
        return status(error.status, { code: error.code, message: error.message });
      }
      if (error instanceof z.ZodError) {
        return status(400, {
          code: "INVALID_INPUT", message: "Confira os dados da mesa.",
          fields: error.issues.map((issue) => ({ field: issue.path.join("."), message: issue.message })),
        });
      }
      if (code === "PARSE" || code === "VALIDATION") {
        return status(400, { code: "INVALID_INPUT", message: "Dados inválidos." });
      }
      return status(500, { code: "INTERNAL_ERROR", message: "Não foi possível concluir a solicitação." });
    })
    .post("/", async ({ request, status }) => {
      const { uid } = await auth.requireAccount(request);
      const { input, coverImage } = await parseCreateBody(request);
      return status(201, await service.create(uid, input, coverImage));
    }, { parse: "none" })
    .get("/", async ({ request }) => {
      const account = await auth.requireAccount(request);
      const search = new URL(request.url).searchParams;
      const query = Object.fromEntries(Object.keys(listMesasSchema.shape).map((key) => {
        const values = search.getAll(key);
        return [key, values.length > 1 ? values : values[0]];
      }));
      return service.list(account, listMesasSchema.parse(query));
    })
    .get("/publicas", async ({ request, query }) => {
      const account = await auth.requireAccount(request);
      return recruitment.discover(account, pagination.parse(query));
    })
    .get("/convites/:token", async ({ request, params }) => {
      const account = await auth.requireAccount(request);
      return recruitment.getLinkedMesa(account, inviteCodeSchema.parse(params.token));
    })
    .post("/convites/:token/solicitacoes", async ({ request, params, status }) => {
      const account = await auth.requireAccount(request);
      const token = inviteCodeSchema.parse(params.token);
      const mesa = await recruitment.getLinkedMesa(account, token);
      const result = await recruitment.requestToJoin(account, mesa.id, { kind: "link", token });
      return status(result.created ? 201 : 200, result.request);
    })
    .get("/:mesaId", async ({ request, params }) => {
      const account = await auth.requireAccount(request);
      return service.get(account, idSchema.parse(params.mesaId));
    })
    .get("/:mesaId/jogadores", async ({ request, params, query }) => {
      const account = await auth.requireAccount(request);
      return service.listPlayers(account, idSchema.parse(params.mesaId), playerPagination.parse(query));
    })
    .get("/:mesaId/fichas/:uid", async ({ request, params }) => {
      const account = await auth.requireAccount(request);
      return sheets.get(account, idSchema.parse(params.mesaId), targetUid.parse(params.uid));
    })
    .put("/:mesaId/fichas/:uid", async ({ request, params, body }) => {
      const account = await auth.requireAccount(request);
      return sheets.save(account, idSchema.parse(params.mesaId), targetUid.parse(params.uid), sheetInputSchema.parse(body));
    })
    .get("/:mesaId/cover", async ({ request, params }) => {
      const account = await auth.requireAccount(request);
      const { bytes, contentType } = await service.readCover(account, idSchema.parse(params.mesaId));
      return new Response(bytes, { headers: {
        "content-type": contentType, "cache-control": "no-store", "x-content-type-options": "nosniff",
      } });
    })
    .patch("/:mesaId", async ({ request, params, body }) => {
      const { uid } = await auth.requireAccount(request);
      return service.updateSettings(uid, idSchema.parse(params.mesaId), updateSettingsSchema.parse(body));
    })
    .put("/:mesaId/sistema", async ({ request, params, body }) => {
      const { uid } = await auth.requireAccount(request);
      return service.updateSystem(uid, idSchema.parse(params.mesaId), updateSystemSchema.parse(body));
    })
    .post("/:mesaId/convites", async ({ request, params, body, status }) => {
      const account = await auth.requireAccount(request);
      const { username } = inviteInput.parse(body);
      const result = await recruitment.invite(account, idSchema.parse(params.mesaId), username);
      return status(result.created ? 201 : 200, result.invite);
    })
    .get("/:mesaId/convites", async ({ request, params, query }) => {
      const account = await auth.requireAccount(request);
      return recruitment.listInvites(account, idSchema.parse(params.mesaId), pagination.parse(query));
    })
    .get("/:mesaId/convites/me", async ({ request, params }) => {
      const account = await auth.requireAccount(request);
      return recruitment.getInvite(account, idSchema.parse(params.mesaId));
    })
    .patch("/:mesaId/convites/me", async ({ request, params, body }) => {
      const account = await auth.requireAccount(request);
      return recruitment.respondToInvite(account, idSchema.parse(params.mesaId), inviteDecision.parse(body).decision);
    })
    .delete("/:mesaId/convites/:uid", async ({ request, params, status }) => {
      const account = await auth.requireAccount(request);
      await recruitment.cancelInvite(account, idSchema.parse(params.mesaId), targetUid.parse(params.uid));
      return status(204);
    })
    .post("/:mesaId/solicitacoes", async ({ request, params, status }) => {
      const account = await auth.requireAccount(request);
      const result = await recruitment.requestToJoin(account, idSchema.parse(params.mesaId), { kind: "public" });
      return status(result.created ? 201 : 200, result.request);
    })
    .get("/:mesaId/solicitacoes", async ({ request, params, query }) => {
      const account = await auth.requireAccount(request);
      return recruitment.listRequests(account, idSchema.parse(params.mesaId), pagination.parse(query));
    })
    .patch("/:mesaId/solicitacoes/:uid", async ({ request, params, body }) => {
      const account = await auth.requireAccount(request);
      return recruitment.decideRequest(account, idSchema.parse(params.mesaId), targetUid.parse(params.uid), joinDecision.parse(body).decision);
    })
    .get("/:mesaId/link-convite", async ({ request, params }) => {
      const account = await auth.requireAccount(request);
      return recruitment.getLink(account, idSchema.parse(params.mesaId));
    })
    .post("/:mesaId/link-convite", async ({ request, params, status }) => {
      const account = await auth.requireAccount(request);
      return status(201, await recruitment.setLink(account, idSchema.parse(params.mesaId), true));
    })
    .delete("/:mesaId/link-convite", async ({ request, params, status }) => {
      const account = await auth.requireAccount(request);
      await recruitment.setLink(account, idSchema.parse(params.mesaId), false);
      return status(204);
    });
}
