import { z } from "zod";

export const idSchema = z.string().regex(/^[a-zA-Z0-9][a-zA-Z0-9_-]{0,63}$/);
const name = z.string().trim().min(1).max(120);
const fieldIdentity = { id: idSchema, name };
const option = z.strictObject(fieldIdentity);
const quickAdjust = z.strictObject({
  minimum: z.number().optional(),
  maximum: z.number().optional(),
  maximumFieldId: idSchema.optional(),
  display: z.enum(["number", "slider"]).optional(),
}).refine(({ maximum, maximumFieldId }) => maximum === undefined || maximumFieldId === undefined, {
  message: "Escolha um máximo fixo ou um campo para o máximo.",
}).refine(({ minimum, maximum }) => minimum === undefined || maximum === undefined || minimum < maximum, {
  message: "O máximo deve ser maior que o mínimo.",
});

const fieldSchema = z.discriminatedUnion("type", [
  z.strictObject({ ...fieldIdentity, type: z.literal("text"), defaultValue: z.string().max(400).optional(), multiline: z.boolean().optional() }),
  z.strictObject({ ...fieldIdentity, type: z.literal("number"), defaultValue: z.number().optional(), quickAdjust: quickAdjust.optional() }),
  z.strictObject({ ...fieldIdentity, type: z.literal("checkbox"), defaultValue: z.boolean().optional() }),
  z.strictObject({
    ...fieldIdentity, type: z.literal("select"), options: z.array(option).min(1).max(40), defaultValue: idSchema.optional(),
  }),
]);

const sectionSchema = z.strictObject({
  id: idSchema, name, fields: z.array(fieldSchema).max(100), repeatable: z.boolean().optional(),
  rows: z.array(z.strictObject({ ...fieldIdentity, fieldIds: z.array(idSchema).min(1).max(16) })).max(100).optional(),
});

export const systemSchema = z.strictObject({ name, sections: z.array(sectionSchema).max(24) }).superRefine((system, context) => {
  const { sections } = system;
  const fields = sections.flatMap((section) => section.fields);
  const byId = new Map(fields.map((field) => [field.id, field]));
  const repeatingSectionByField = new Map(sections.filter(({ repeatable }) => repeatable)
    .flatMap((section) => section.fields.map((field) => [field.id, section.id] as const)));
  if (fields.length > 150 || byId.size !== fields.length) {
    context.addIssue({ code: "custom", path: ["sections"], message: "Use até 150 campos com identificadores únicos." });
  }
  if (new Set(sections.map((section) => section.id)).size !== sections.length) {
    context.addIssue({ code: "custom", path: ["sections"], message: "Os identificadores das seções devem ser únicos." });
  }
  if (Buffer.byteLength(JSON.stringify(system)) > 450 * 1024) {
    context.addIssue({ code: "custom", path: ["sections"], message: "O modelo da ficha excede o tamanho máximo." });
  }

  for (const [index, section] of sections.entries()) {
    const path = ["sections", index];
    const ownIds = new Set(section.fields.map((field) => field.id));
    const rows = section.rows ?? [];
    const rowFields = rows.flatMap((row) => row.fieldIds);
    if (new Set(rows.map((row) => row.id)).size !== rows.length || new Set(rowFields).size !== rowFields.length) {
      context.addIssue({ code: "custom", path: [...path, "rows"], message: "Use identificadores únicos e atribua cada campo a uma única linha." });
    }
    if (rowFields.some((id) => !ownIds.has(id))) {
      context.addIssue({ code: "custom", path: [...path, "rows"], message: "Uma linha só pode referenciar campos da própria seção." });
    }
    for (const [fieldIndex, field] of section.fields.entries()) {
      const fieldPath = [...path, "fields", fieldIndex];
      if (field.type === "select") {
        const optionIds = new Set(field.options.map(({ id }) => id));
        if (optionIds.size !== field.options.length) {
          context.addIssue({ code: "custom", path: [...fieldPath, "options"], message: "As opções precisam de identificadores únicos." });
        }
        if (field.defaultValue !== undefined && !optionIds.has(field.defaultValue)) {
          context.addIssue({ code: "custom", path: [...fieldPath, "defaultValue"], message: "Escolha uma das opções como valor padrão." });
        }
      }
      const maximumId = field.type === "number" ? field.quickAdjust?.maximumFieldId : undefined;
      if (!maximumId) continue;
      const maximumScope = repeatingSectionByField.get(maximumId);
      if (byId.get(maximumId)?.type !== "number" || maximumId === field.id || (maximumScope && maximumScope !== section.id)) {
        context.addIssue({ code: "custom", path: fieldPath, message: `Informe outro campo numérico como máximo de ${field.name}.` });
      }
    }
  }
});

export const updateSystemSchema = systemSchema.safeExtend({ revision: z.number().int().positive() });
export type SheetSystem = z.infer<typeof systemSchema>;
export type SheetField = z.infer<typeof fieldSchema>;
export type UpdateSystem = z.infer<typeof updateSystemSchema>;
