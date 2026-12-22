import { Elysia } from "elysia";
import { z } from "zod";
import { AuthError, type AuthService } from "../auth/auth.service";
import type { NotificationsService } from "./notifications.service";

const notificationId = z.string().regex(/^\d{13}-[a-f0-9-]{36}$/);
const pagination = z.object({
  limit: z.string().regex(/^\d{1,2}$/).transform(Number).pipe(z.number().int().min(1).max(50)).default(20),
  cursor: notificationId.optional(),
});

export function notificationsController(auth: AuthService, service: NotificationsService) {
  return new Elysia({ prefix: "/notifications" })
    .onRequest(({ set }) => { set.headers["cache-control"] = "no-store"; })
    .onError(({ error, status }) => {
      if (error instanceof AuthError) return status(error.status, { code: error.code, message: error.message });
      if (error instanceof z.ZodError) return status(400, { code: "INVALID_INPUT", message: "Parâmetros inválidos." });
      return status(500, { code: "INTERNAL_ERROR", message: "Não foi possível consultar as notificações." });
    })
    .get("/", async ({ request, query }) => {
      const { uid } = await auth.requireAccount(request);
      const { limit, cursor } = pagination.parse(query);
      return service.list(uid, limit, cursor);
    })
    .patch("/:notificationId/read", async ({ request, params, status }) => {
      const { uid } = await auth.requireAccount(request);
      const result = await service.markRead(uid, notificationId.parse(params.notificationId));
      return result ?? status(404, { code: "NOTIFICATION_NOT_FOUND", message: "Notificação não encontrada." });
    });
}
