import { z } from "zod";

export const pronounOptions = [
	{ value: "ele/dele", label: "Ele/Dele" },
	{ value: "ela/dela", label: "Ela/Dela" },
	{ value: "elu/delu", label: "Elu/Delu" },
	{ value: "qualquer", label: "Qualquer pronome" },
] as const;

export const profileSchema = z.object({
	displayName: z
		.string()
		.trim()
		.min(1, "Informe como você quer ser chamado.")
		.max(100, "Use até 100 caracteres."),
	username: z
		.string()
		.trim()
		.toLowerCase()
		.regex(/^[a-z0-9_]{3,32}$/, "Use de 3 a 32 letras, números ou _.")
		.refine(
			(value) => !/^__.*__$/.test(value),
			"Este nome de usuário é reservado.",
		),
	birthDate: z.iso
		.date("Informe uma data de nascimento válida.")
		.refine(
			(value) =>
				value >= "0001-01-01" && value <= new Date().toISOString().slice(0, 10),
			"A data de nascimento não pode estar no futuro.",
		),
	pronouns: z.enum(["ele/dele", "ela/dela", "elu/delu", "qualquer", ""]),
});

export const loginSchema = z.object({
	email: z.email("Informe um email válido."),
	password: z.string().min(1, "Informe sua senha."),
});

export const registrationSchema = profileSchema.extend({
	email: z.email("Informe um email válido."),
	password: z.string().min(6, "Use pelo menos 6 caracteres."),
});

export const recoveryEmailSchema = loginSchema.pick({ email: true });
export const recoveryCodeSchema = z.object({
	code: z
		.string()
		.trim()
		.regex(/^\d{6}$/, "Informe os 6 dígitos do código."),
});

export const resetPasswordSchema = z
	.object({
		password: registrationSchema.shape.password,
		confirmPassword: z.string().min(1, "Confirme a nova senha."),
	})
	.refine(({ password, confirmPassword }) => password === confirmPassword, {
		path: ["confirmPassword"],
		message: "As senhas não coincidem.",
	});

export type ProfileInput = z.infer<typeof profileSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type RegistrationInput = z.infer<typeof registrationSchema>;
export type RecoveryEmailInput = z.infer<typeof recoveryEmailSchema>;
export type RecoveryCodeInput = z.infer<typeof recoveryCodeSchema>;
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;

export const emptyProfile: ProfileInput = {
	displayName: "",
	username: "",
	birthDate: "",
	pronouns: "",
};
