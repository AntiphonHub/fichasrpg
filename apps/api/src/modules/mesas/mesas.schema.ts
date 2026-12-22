import { z } from "zod";
import { idSchema, systemSchema } from "../sistemas/sistemas.schema";

export { idSchema, updateSystemSchema } from "../sistemas/sistemas.schema";
const name = z.string().trim().min(1).max(120);

const schedule = z.strictObject({
  startDate: z.iso.date(),
  time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
  timeZone: z.string().min(1).max(80).refine((value) => {
    if (/^[+-]/.test(value)) return false;
    try {
      new Intl.DateTimeFormat("pt-BR", { timeZone: value });
      return true;
    } catch {
      return false;
    }
  }, "Informe um fuso horário válido."),
  recurrence: z.enum(["once", "weekly"]),
  notes: z.string().trim().max(1000).optional(),
});

const settings = z.strictObject({
  name,
  description: z.string().trim().max(4000),
  visibility: z.enum(["public", "private"]),
  adultsOnly: z.boolean(),
  usesAi: z.boolean(),
  contentWarning: z.string().trim().max(1000).nullable(),
  recruitmentOpen: z.boolean(),
  schedule: schedule.nullable(),
});

export const settingsSchema = settings
  .refine((input) => input.visibility !== "public" || input.schedule !== null, {
    path: ["schedule"], message: "Informe a agenda da mesa pública.",
  })
  .refine((input) => input.visibility !== "private" || !input.recruitmentOpen, {
    path: ["recruitmentOpen"], message: "Apenas mesas públicas podem abrir inscrições públicas.",
  });

export const updateSettingsSchema = settings.partial().refine((value) => Object.keys(value).length > 0, {
  message: "Informe pelo menos uma configuração para alterar.",
});

export const createMesaSchema = settings.extend({
  contentWarning: settings.shape.contentWarning.default(null),
  recruitmentOpen: settings.shape.recruitmentOpen.default(false),
  schedule: settings.shape.schedule.default(null),
  system: systemSchema.optional(),
  presetId: idSchema.optional(),
}).superRefine(({ system, presetId, ...input }, context) => {
  if (!system && !presetId) context.addIssue({ code: "custom", path: ["system"], message: "Crie um sistema ou escolha um preset." });
  const parsed = settingsSchema.safeParse(input);
  if (!parsed.success) {
    for (const { path, message } of parsed.error.issues) context.addIssue({ code: "custom", path, message });
  }
});

const queryBoolean = z.enum(["true", "false"]).transform((value) => value === "true").optional();

export const listMesasSchema = z.object({
  limit: z.string().regex(/^\d{1,2}$/).transform(Number).pipe(z.number().int().min(1).max(50)).default(20),
  cursor: idSchema.optional(),
  role: z.enum(["all", "master", "player"]).default("all"),
  system: name.optional(),
  visibility: settings.shape.visibility.optional(),
  usesAi: queryBoolean,
  adultsOnly: queryBoolean,
  recruitmentOpen: queryBoolean,
});

export type MesaSettings = z.infer<typeof settingsSchema>;
export type CreateMesa = z.infer<typeof createMesaSchema>;
export type ListMesas = z.infer<typeof listMesasSchema>;
export type UpdateSettings = z.infer<typeof updateSettingsSchema>;
