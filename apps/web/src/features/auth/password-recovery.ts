import { confirmPasswordReset, verifyPasswordResetCode } from "firebase/auth";
import { requireFirebaseAuth } from "@/config/firebase";
import { AuthApiError, apiUrl } from "./auth-api";

type RecoveryRequest = {
	requestId: string;
	expiresIn: number;
	resendAfter: number;
};
type RecoveryGrant = { resetToken: string; expiresIn: number };

async function postRecovery<T>(path: string, input: object): Promise<T> {
	let response: Response;
	try {
		response = await fetch(`${apiUrl}/auth/password-recovery/${path}`, {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify(input),
			cache: "no-store",
		});
	} catch {
		throw new AuthApiError(
			"NETWORK_ERROR",
			"Não foi possível conectar ao servidor. Tente novamente.",
		);
	}
	if (!response.ok) {
		const payload = await response.json().catch(() => null);
		throw new AuthApiError(
			payload?.code || "RECOVERY_UNAVAILABLE",
			payload?.message ||
				"Não foi possível concluir a recuperação. Tente novamente.",
		);
	}
	return response.json();
}

export const requestPasswordRecovery = (email: string) =>
	postRecovery<RecoveryRequest>("request", { email });
export const verifyPasswordRecoveryCode = (
	email: string,
	requestId: string,
	code: string,
) => postRecovery<RecoveryGrant>("verify", { email, requestId, code });
export const completePasswordRecovery = (
	email: string,
	requestId: string,
	resetToken: string,
	password: string,
) =>
	postRecovery<{ success: boolean }>("reset", {
		email,
		requestId,
		resetToken,
		password,
	});

// Links Firebase emitidos antes da migração continuam válidos até expirarem.
export async function verifyRecoveryLink(
	code: string | undefined,
	apiKey?: string,
) {
	const auth = requireFirebaseAuth();
	if (!code || (apiKey && apiKey !== auth.app.options.apiKey)) {
		throw new AuthApiError(
			"INVALID_RECOVERY_LINK",
			"Este link de recuperação é inválido. Solicite um novo email.",
		);
	}
	await verifyPasswordResetCode(auth, code);
}

export async function resetPassword(code: string, password: string) {
	await confirmPasswordReset(requireFirebaseAuth(), code, password);
}
