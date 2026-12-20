import { z } from "zod";

export const pronounsSchema = z.enum(["ele/dele", "ela/dela", "elu/delu", "qualquer"]).nullable();
export const updatePronounsSchema = z.strictObject({ pronouns: pronounsSchema });

export const onboardingSchema = z.strictObject({
  displayName: z.string().trim().min(1, "Informe como você quer ser chamado.").max(100, "Use até 100 caracteres."),
  username: z.string().trim().toLowerCase()
    .regex(/^[a-z0-9_]{3,32}$/, "Use de 3 a 32 letras de a a z, números ou underscores.")
    .refine((value) => !/^__.*__$/.test(value), "Este nome de usuário é reservado."),
  birthDate: z.iso.date().refine(
    (value) => value >= "0001-01-01" && value <= new Date().toISOString().slice(0, 10),
    "Informe uma data de nascimento válida que não esteja no futuro.",
  ),
  pronouns: pronounsSchema.optional(),
});

export type OnboardingInput = z.infer<typeof onboardingSchema>;
export type Pronouns = z.infer<typeof pronounsSchema>;
