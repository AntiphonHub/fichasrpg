import { z } from "zod";

const envSchema = z.object({
  PORT: z.coerce.number().int().min(1).max(65535).default(3001),
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  CORS_ORIGINS: z.string().default("http://localhost:3000"),
  FIREBASE_PROJECT_ID: z.string().min(1).optional(),
  FIREBASE_CLIENT_EMAIL: z.email().optional(),
  FIREBASE_PRIVATE_KEY: z.string().min(1).optional(),
  R2_ENDPOINT: z.url({ protocol: /^https$/ }).optional(),
  R2_BUCKET: z.string().trim().min(1).optional(),
  R2_ACCESS_KEY_ID: z.string().trim().min(1).optional(),
  R2_SECRET_ACCESS_KEY: z.string().trim().min(1).optional(),
  RESEND_API_KEY: z.string().trim().min(1).optional(),
  RESEND_FROM_EMAIL: z.string().trim().min(1).optional(),
  PASSWORD_RECOVERY_SECRET: z.string().min(32).optional(),
}).superRefine((value, ctx) => {
  const hasEmail = Boolean(value.FIREBASE_CLIENT_EMAIL);
  const hasKey = Boolean(value.FIREBASE_PRIVATE_KEY);
  if (hasEmail !== hasKey || ((hasEmail || hasKey) && !value.FIREBASE_PROJECT_ID)) {
    ctx.addIssue({ code: "custom", message: "Informe project ID, client email e private key juntos para a conta de serviço." });
  }
  const r2 = [value.R2_ENDPOINT, value.R2_BUCKET, value.R2_ACCESS_KEY_ID, value.R2_SECRET_ACCESS_KEY];
  if (r2.some(Boolean) && !r2.every(Boolean)) {
    ctx.addIssue({ code: "custom", message: "Informe todas as variáveis de configuração do R2." });
  }
});

export const env = envSchema.parse(process.env);
