import type { User } from "firebase/auth";
import type { ProfileInput } from "./schemas/auth.schema";
import type { Session } from "./types/auth";

export const apiUrl = (
	import.meta.env.VITE_API_URL || "http://localhost:3001"
).replace(/\/$/, "");

export class AuthApiError extends Error {
	constructor(
		public readonly code: string,
		message: string,
		public readonly fields: { field: string; message: string }[] = [],
	) {
		super(message);
	}
}

async function requestSession(
	user: User,
	path: string,
	input?: ProfileInput,
): Promise<Session> {
	let response: Response;
	try {
		const token = await user.getIdToken();
		response = await fetch(`${apiUrl}/auth/${path}`, {
			method: input ? "POST" : "GET",
			headers: {
				Authorization: `Bearer ${token}`,
				...(input ? { "Content-Type": "application/json" } : {}),
			},
			...(input
				? {
						body: JSON.stringify({
							...input,
							pronouns: input.pronouns || null,
						}),
					}
				: {}),
			cache: "no-store",
		});
	} catch (error) {
		if (error instanceof Error && "code" in error) throw error;
		throw new AuthApiError(
			"NETWORK_ERROR",
			"Não foi possível conectar ao servidor. Tente novamente.",
		);
	}

	if (!response.ok) {
		const payload = await response.json().catch(() => null);
		throw new AuthApiError(
			payload?.code || "REQUEST_FAILED",
			payload?.message || "Não foi possível concluir a solicitação.",
			payload?.fields,
		);
	}
	return response.json();
}

export const getSession = (user: User) => requestSession(user, "session");
export async function completeOnboarding(user: User, input: ProfileInput) {
	try {
		return await requestSession(user, "onboarding", input);
	} catch (error) {
		if (
			error instanceof AuthApiError &&
			error.code === "ONBOARDING_COMPLETED"
		) {
			const session = await getSession(user);
			if (!session.onboardingRequired && session.profile) return session;
		}
		throw error;
	}
}

const firebaseMessages: Record<string, string> = {
	"auth/invalid-credential": "Email ou senha incorretos.",
	"auth/wrong-password": "Email ou senha incorretos.",
	"auth/user-not-found": "Email ou senha incorretos.",
	"auth/email-already-in-use":
		"Já existe uma conta com este email. Entre com sua conta.",
	"auth/weak-password": "Escolha uma senha mais forte.",
	"auth/invalid-email": "Informe um email válido.",
	"auth/user-disabled": "Esta conta está desativada.",
	"auth/user-token-expired": "Sua sessão expirou. Entre novamente.",
	"auth/expired-action-code":
		"O link de recuperação expirou. Solicite outro email.",
	"auth/invalid-action-code":
		"O link de recuperação é inválido ou já foi utilizado.",
	"auth/missing-email": "Informe seu email.",
	"auth/password-does-not-meet-requirements":
		"A nova senha não atende aos requisitos de segurança.",
	"auth/popup-closed-by-user": "A entrada com Google foi cancelada.",
	"auth/cancelled-popup-request": "A entrada com Google foi cancelada.",
	"auth/popup-blocked":
		"Permita a abertura de janelas no navegador e tente novamente.",
	"auth/account-exists-with-different-credential":
		"Este email já está associado a outro método de entrada. Entre com a conta existente.",
	"auth/network-request-failed": "Verifique sua conexão e tente novamente.",
	"auth/too-many-requests":
		"Muitas tentativas. Aguarde um pouco e tente novamente.",
	"auth/operation-not-allowed":
		"Este método de entrada ainda não está disponível.",
	"auth/unauthorized-domain":
		"Este endereço ainda não está autorizado no Firebase.",
};

export function authErrorMessage(error: unknown): string {
	if (error instanceof AuthApiError) return error.message;
	if (typeof error === "object" && error !== null && "code" in error) {
		return (
			firebaseMessages[String(error.code)] ??
			"Não foi possível autenticar. Tente novamente."
		);
	}
	if (
		error instanceof Error &&
		error.message.startsWith("A autenticação ainda não está configurada")
	)
		return error.message;
	return "Não foi possível concluir a solicitação. Tente novamente.";
}
