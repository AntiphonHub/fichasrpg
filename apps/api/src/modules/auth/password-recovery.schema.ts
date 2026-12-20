import { z } from "zod";

const email = z.string().trim().toLowerCase().max(254).pipe(z.email());
const requestId = z.uuid();

export const requestRecoverySchema = z.strictObject({ email });
export const verifyRecoverySchema = z.strictObject({
  email,
  requestId,
  code: z.string().regex(/^\d{6}$/),
});
export const resetPasswordSchema = z.strictObject({
  email,
  requestId,
  resetToken: z.string().regex(/^[A-Za-z0-9_-]{43}$/),
  password: z.string().min(6).max(4096),
});

export type VerifyRecoveryInput = z.infer<typeof verifyRecoverySchema>;
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;
