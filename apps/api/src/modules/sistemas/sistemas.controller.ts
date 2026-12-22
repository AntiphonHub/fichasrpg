import { Elysia } from "elysia";
import { z } from "zod";
import { AuthError, type AuthService } from "../auth/auth.service";
import { idSchema } from "./sistemas.schema";
import { dndCover, type SistemasService } from "./sistemas.service";

const querySchema = z.object({ scope: z.literal("presets").default("presets") });
const notFound = { code: "PRESET_NOT_FOUND", message: "Preset não encontrado." };

export function sistemasController(auth: AuthService, service: SistemasService) {
  return new Elysia({ prefix: "/sistemas" })
    .onRequest(({ set }) => { set.headers["cache-control"] = "no-store"; })
    .onError(({ error, status }) => {
      if (error instanceof AuthError) return status(error.status, { code: error.code, message: error.message });
      if (error instanceof z.ZodError) return status(400, { code: "INVALID_INPUT", message: "Parâmetros inválidos." });
      return status(500, { code: "INTERNAL_ERROR", message: "Não foi possível consultar os sistemas." });
    })
    .get("/", async ({ request, query }) => {
      await auth.requireAccount(request);
      querySchema.parse(query);
      return service.listPresets();
    })
    .get("/:id", async ({ request, params, status }) => {
      await auth.requireAccount(request);
      return service.getPreset(idSchema.parse(params.id)) ?? status(404, notFound);
    })
    .get("/:id/cover", async ({ request, params, status }) => {
      await auth.requireAccount(request);
      const bytes = await service.readPresetCover(idSchema.parse(params.id));
      if (!bytes) return status(404, notFound);
      return new Response(bytes, { headers: {
        "content-type": dndCover.type, "cache-control": "no-store", "x-content-type-options": "nosniff",
      } });
    });
}
