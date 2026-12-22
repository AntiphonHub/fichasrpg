import { z } from "zod";

const value = z.union([
	z.string().max(4000),
	z.number(),
	z.boolean(),
	z.null(),
]);
const fields = z.record(z.string(), value);
export const sheetFormSchema = z.object({
	revision: z.number().int().min(0),
	systemRevision: z.number().int().positive(),
	name: z.string().trim().min(1, "Informe o nome do personagem.").max(120),
	values: fields,
	rows: z.record(
		z.string(),
		z.array(z.object({ id: z.string(), values: fields })).max(100),
	),
	inventory: z
		.array(
			z.object({
				id: z.string(),
				name: z.string().trim().min(1, "Informe o nome do item.").max(120),
				quantity: z
					.number({ error: "Informe a quantidade." })
					.int("Use um número inteiro.")
					.min(1, "Use pelo menos 1.")
					.max(99999),
				notes: z.string().trim().max(1000),
			}),
		)
		.max(100),
});

export type MesaSheet = z.infer<typeof sheetFormSchema>;
export type SheetValues = MesaSheet["values"];
type BaseField = { id: string; name: string };
export type SheetField = BaseField &
	(
		| { type: "text"; defaultValue?: string; multiline?: boolean }
		| { type: "checkbox"; defaultValue?: boolean }
		| { type: "select"; defaultValue?: string; options: BaseField[] }
		| {
				type: "number";
				defaultValue?: number;
				quickAdjust?: {
					minimum?: number;
					maximum?: number;
					maximumFieldId?: string;
					display?: "number" | "slider";
				};
		  }
	);
export type SheetSection = BaseField & {
	fields: SheetField[];
	repeatable?: boolean;
	rows?: (BaseField & { fieldIds: string[] })[];
};
