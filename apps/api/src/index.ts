import type { S3Client } from "bun";
import { Elysia } from "elysia";
import { corsConfig } from "./config/cors";
import { env } from "./config/env";
import { firebaseAuth, firestore } from "./config/firebase";
import { coverStorage } from "./config/r2";
import { authController } from "./modules/auth/auth.controller";
import { AuthService } from "./modules/auth/auth.service";
import { passwordRecoveryController } from "./modules/auth/password-recovery.controller";
import { ResendRecoveryEmailSender } from "./modules/auth/password-recovery.email";
import { PasswordRecoveryService } from "./modules/auth/password-recovery.service";
import { mesasController } from "./modules/mesas/mesas.controller";
import { MesaSheetsService } from "./modules/mesas/mesa-sheets.service";
import { MesasService } from "./modules/mesas/mesas.service";
import { MesasRecruitmentService } from "./modules/mesas/mesas-recruitment.service";
import { notificationsController } from "./modules/notifications/notifications.controller";
import { NotificationsService } from "./modules/notifications/notifications.service";
import { sistemasController } from "./modules/sistemas/sistemas.controller";
import { SistemasService } from "./modules/sistemas/sistemas.service";

const passwordRecovery = env.RESEND_API_KEY && env.RESEND_FROM_EMAIL && env.PASSWORD_RECOVERY_SECRET
  ? new PasswordRecoveryService(firebaseAuth, firestore, new ResendRecoveryEmailSender(env.RESEND_API_KEY, env.RESEND_FROM_EMAIL), env.PASSWORD_RECOVERY_SECRET)
  : null;

const auth = new AuthService(firebaseAuth, firestore);

export function createApp(storage: S3Client | null = coverStorage) {
  const notifications = new NotificationsService(firestore);
  const sistemas = new SistemasService(storage);
  return new Elysia()
    .use(corsConfig)
    .use(authController(auth))
    .use(passwordRecoveryController(passwordRecovery))
    .use(sistemasController(auth, sistemas))
    .use(mesasController(auth, new MesasService(firestore, storage, sistemas), new MesasRecruitmentService(firestore, notifications), new MesaSheetsService(firestore)))
    .use(notificationsController(auth, notifications))
    .get("/health", () => ({ status: "ok" }));
}

export const app = createApp();

if (import.meta.main) {
  app.listen(env.PORT);
  console.log(`API disponível na porta ${env.PORT}`);
}
