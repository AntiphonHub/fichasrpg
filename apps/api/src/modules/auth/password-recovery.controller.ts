import { Elysia } from "elysia";
import {
  requestRecoverySchema,
  resetPasswordSchema,
  verifyRecoverySchema,
} from "./password-recovery.schema";
import {
  PasswordRecoveryError,
  PasswordRecoveryService,
} from "./password-recovery.service";

export function passwordRecoveryController(
  service: PasswordRecoveryService | null,
) {
  function requireService() {
    if (!service)
      throw new PasswordRecoveryError(
        503,
        "RECOVERY_UNAVAILABLE",
        "A recuperação de senha está indisponível no momento. Tente novamente mais tarde.",
      );
    return service;
  }

  return new Elysia({ prefix: "/auth/password-recovery" })
    .onRequest(({ set }) => {
      set.headers["cache-control"] = "no-store";
    })
    .onError(({ error, code, status }) => {
      if (error instanceof PasswordRecoveryError)
        return status(error.status, {
          code: error.code,
          message: error.message,
        });
      if (code === "PARSE" || code === "VALIDATION")
        return status(400, {
          code: "INVALID_INPUT",
          message: "Dados inválidos.",
        });
      return status(503, {
        code: "RECOVERY_UNAVAILABLE",
        message:
          "Não foi possível concluir a recuperação. Tente novamente mais tarde.",
      });
    })
    .post("/request", async ({ body, status, request, server }) => {
      const input = requestRecoverySchema.safeParse(body);
      if (!input.success)
        return status(400, {
          code: "INVALID_INPUT",
          message: "Informe um email válido.",
        });
      const result = await requireService().requestCode(
        input.data.email,
        server?.requestIP(request)?.address,
      );
      return status(202, result);
    })
    .post("/verify", async ({ body, status, request, server }) => {
      const input = verifyRecoverySchema.safeParse(body);
      if (!input.success)
        return status(400, {
          code: "INVALID_INPUT",
          message: "Informe um código de 6 dígitos válido.",
        });
      return requireService().verifyCode(
        input.data,
        server?.requestIP(request)?.address,
      );
    })
    .post("/reset", async ({ body, status, request, server }) => {
      const input = resetPasswordSchema.safeParse(body);
      if (!input.success)
        return status(400, {
          code: "INVALID_INPUT",
          message: "Confira os dados e a nova senha.",
        });
      await requireService().resetPassword(
        input.data,
        server?.requestIP(request)?.address,
      );
      return { success: true };
    });
}
