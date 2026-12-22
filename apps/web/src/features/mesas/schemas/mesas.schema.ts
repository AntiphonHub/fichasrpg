import { z } from "zod";

export const mesaRoleSchema = z.enum(["master", "player"]);

export const createMesaFormSchema = z
	.object({
		name: z.string().trim().min(1, "Informe o nome da mesa.").max(120),
		description: z.string().trim().max(4000),
		preset: z.string().min(1, "Escolha um sistema de fichas."),
		systemName: z.string().trim().max(120),
		visibility: z.enum(["private", "public"]),
		adultsOnly: z.boolean(),
		usesAi: z.boolean(),
		contentWarning: z.string().trim().max(1000),
		recruitmentOpen: z.boolean(),
		startDate: z.string(),
		time: z.string(),
		timeZone: z.string().trim().max(80),
		recurrence: z.enum(["once", "weekly"]),
		coverImage: z
			.file()
			.max(5 * 1024 * 1024, "A capa pode ter até 5 MiB.")
			.mime(
				["image/png", "image/jpeg", "image/webp"],
				"Escolha uma imagem PNG, JPEG ou WebP.",
			)
			.nullable(),
	})
	.superRefine((input, context) => {
		if (input.preset === "custom" && !input.systemName) {
			context.addIssue({
				code: "custom",
				path: ["systemName"],
				message: "Informe o nome do sistema.",
			});
		}
		if (input.visibility === "public") {
			if (!z.iso.date().safeParse(input.startDate).success)
				context.addIssue({
					code: "custom",
					path: ["startDate"],
					message: "Informe a data de início.",
				});
			if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(input.time))
				context.addIssue({
					code: "custom",
					path: ["time"],
					message: "Informe o horário.",
				});
			if (!input.timeZone)
				context.addIssue({
					code: "custom",
					path: ["timeZone"],
					message: "Informe o fuso horário.",
				});
		}
	});

export type CreateMesaInput = z.infer<typeof createMesaFormSchema>;

const uuidCode = z.uuid();
const shortCode = /^[2-9A-HJ-NP-Z]{5}-[2-9A-HJ-NP-Z]{5}$/;

function isInviteCode(code: string) {
	return shortCode.test(code) || uuidCode.safeParse(code).success;
}

function normalizeInviteCode(value: string) {
	const code = value.trim();
	if (uuidCode.safeParse(code).success) return code.toLowerCase();
	const compact = code.toUpperCase().replace(/[\s-]/g, "");
	return `${compact.slice(0, 5)}-${compact.slice(5)}`;
}

function extractInviteCode(value: string) {
	const code = value.trim();
	const normalized = normalizeInviteCode(code);
	if (isInviteCode(normalized)) return normalized;
	try {
		const url = new URL(code, "https://invite.local");
		const fromQuery =
			url.pathname === "/mesas" ? url.searchParams.get("convite") : null;
		const fromPath = url.pathname.match(/^\/mesas\/convites\/([^/]+)\/?$/)?.[1];
		return normalizeInviteCode(fromQuery ?? fromPath ?? "");
	} catch {
		return "";
	}
}

export const inviteFormSchema = z.object({
	code: z
		.string()
		.transform(extractInviteCode)
		.refine(isInviteCode, "Informe um código ou link de convite válido."),
});

export const mesaInviteUsernameSchema = z.object({
	username: z
		.string()
		.trim()
		.transform((value) => value.replace(/^@/, "").toLowerCase())
		.pipe(
			z
				.string()
				.regex(
					/^[a-z0-9_]{3,32}$/,
					"Informe um @ de 3 a 32 letras, números ou underscores.",
				),
		)
		.refine(
			(value) => !/^__.*__$/.test(value),
			"Esse nome de usuário é reservado.",
		),
});
