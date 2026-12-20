import { Elysia } from "elysia";
import { onboardingSchema, updatePronounsSchema } from "./auth.schema";
import { AuthError, AuthService } from "./auth.service";

export function authController(service: AuthService) {
  return new Elysia({ prefix: "/auth" })
    .onRequest(({ set }) => {
      set.headers["cache-control"] = "no-store";
    })
    .onError(({ error, code, status }) => {
      if (error instanceof AuthError) {
        return status(error.status, { code: error.code, message: error.message });
      }
      if (code === "PARSE" || code === "VALIDATION") {
        return status(400, { code: "INVALID_INPUT", message: "Dados inválidos." });
      }
      return status(500, { code: "INTERNAL_ERROR", message: "Não foi possível concluir a solicitação." });
    })
    .get("/session", async ({ request }) => {
      const identity = await service.authenticate(request.headers.get("authorization"));
      return service.getSession(identity);
    })
    .post("/onboarding", async ({ request, body, status }) => {
      const identity = await service.authenticate(request.headers.get("authorization"));
      const input = onboardingSchema.safeParse(body);
      if (!input.success) {
        return status(400, {
          code: "INVALID_INPUT",
          message: "Confira os dados do cadastro.",
          fields: input.error.issues.map((issue) => ({ field: issue.path.join("."), message: issue.message })),
        });
      }
      const result = await service.completeOnboarding(identity, input.data);
      return status(result.created ? 201 : 200, {
        identity,
        onboardingRequired: false,
        profile: result.profile,
      });
    })
    .patch("/profile/pronouns", async ({ request, body, status }) => {
      const identity = await service.authenticate(request.headers.get("authorization"));
      const input = updatePronounsSchema.safeParse(body);
      if (!input.success) {
        return status(400, { code: "INVALID_INPUT", message: "Informe uma opção de pronomes válida ou null para remover a preferência." });
      }
      return service.updatePronouns(identity, input.data.pronouns);
    });
}
