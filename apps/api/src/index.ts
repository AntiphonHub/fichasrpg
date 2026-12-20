import { Elysia } from "elysia";
import { corsConfig } from "./config/cors";
import { env } from "./config/env";
import { firebaseAuth, firestore } from "./config/firebase";
import { authController } from "./modules/auth/auth.controller";
import { AuthService } from "./modules/auth/auth.service";
import { passwordRecoveryController } from "./modules/auth/password-recovery.controller";
import { ResendRecoveryEmailSender } from "./modules/auth/password-recovery.email";
import { PasswordRecoveryService } from "./modules/auth/password-recovery.service";

const passwordRecovery = env.RESEND_API_KEY && env.RESEND_FROM_EMAIL && env.PASSWORD_RECOVERY_SECRET
  ? new PasswordRecoveryService(firebaseAuth, firestore, new ResendRecoveryEmailSender(env.RESEND_API_KEY, env.RESEND_FROM_EMAIL), env.PASSWORD_RECOVERY_SECRET)
  : null;

export const app = new Elysia()
  .use(corsConfig)
  .use(authController(new AuthService(firebaseAuth, firestore)))
  .use(passwordRecoveryController(passwordRecovery))
  .get("/health", () => ({ status: "ok" }));

if (import.meta.main) {
  app.listen(env.PORT);
  console.log(`API disponível na porta ${env.PORT}`);
}
