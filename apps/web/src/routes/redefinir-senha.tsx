import { useMutation } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { firebaseAuth } from "@/config/firebase";
import { AuthApiError } from "@/features/auth/auth-api";
import {
	resetPassword,
	verifyRecoveryLink,
} from "@/features/auth/password-recovery";
import {
	RecoveryLinkErrorScreen,
	RecoveryLinkLoadingScreen,
	RecoveryPasswordScreen,
	RecoverySuccessScreen,
} from "@/features/auth/screens/password-recovery-screen";

type EmailActionSearch = {
	mode?: string;
	oobCode?: string;
	apiKey?: string;
	continueUrl?: string;
	lang?: string;
};

function readString(value: unknown) {
	return typeof value === "string" ? value : undefined;
}

export const Route = createFileRoute("/redefinir-senha")({
	validateSearch: (search: Record<string, unknown>): EmailActionSearch => ({
		mode: readString(search.mode),
		oobCode: readString(search.oobCode),
		apiKey: readString(search.apiKey),
		continueUrl: readString(search.continueUrl),
		lang: readString(search.lang),
	}),
	component: ResetPasswordRoute,
});

const defaultActionModes = new Set([
	"verifyEmail",
	"recoverEmail",
	"verifyAndChangeEmail",
	"revertSecondFactorAddition",
	"signIn",
]);

function invalidLink() {
	return new AuthApiError(
		"INVALID_RECOVERY_LINK",
		"Este link de recuperação é inválido. Solicite um novo email.",
	);
}

function ResetPasswordRoute() {
	const search = Route.useSearch();
	const navigate = Route.useNavigate();
	const [completed, setCompleted] = useState(false);
	const [attempt, setAttempt] = useState(0);

	if (completed) return <RecoverySuccessScreen />;
	if (
		!search.oobCode ||
		(search.apiKey &&
			firebaseAuth &&
			search.apiKey !== firebaseAuth.app.options.apiKey)
	) {
		return <RecoveryLinkErrorScreen error={invalidLink()} />;
	}
	if (search.mode && defaultActionModes.has(search.mode)) {
		return <DefaultEmailAction search={search} />;
	}
	if (search.mode !== "resetPassword")
		return <RecoveryLinkErrorScreen error={invalidLink()} />;

	return (
		<VerifiedResetForm
			key={`${search.oobCode}:${search.apiKey ?? ""}:${attempt}`}
			code={search.oobCode}
			apiKey={search.apiKey}
			onRetry={() => setAttempt((value) => value + 1)}
			onCompleted={() => {
				setCompleted(true);
				void navigate({ search: {}, replace: true });
			}}
		/>
	);
}

// O callback de emails é compartilhado pelo Firebase. Preserve o handler
// original para as demais operações de gerenciamento de conta.
function DefaultEmailAction({ search }: { search: EmailActionSearch }) {
	const domain = firebaseAuth?.app.options.authDomain;
	const url = domain ? new URL(`https://${domain}/__/auth/action`) : null;
	if (url) {
		for (const [key, value] of Object.entries(search)) {
			if (value !== undefined) url.searchParams.set(key, value);
		}
	}
	const destination = url?.toString();
	useEffect(() => {
		if (destination) window.location.replace(destination);
	}, [destination]);
	return destination ? (
		<RecoveryLinkLoadingScreen />
	) : (
		<RecoveryLinkErrorScreen error={invalidLink()} />
	);
}

type Verification =
	| { status: "pending" }
	| { status: "valid" }
	| { status: "error"; error: unknown };

function VerifiedResetForm({
	code,
	apiKey,
	onCompleted,
	onRetry,
}: {
	code: string;
	apiKey?: string;
	onCompleted: () => void;
	onRetry: () => void;
}) {
	const [verification, setVerification] = useState<Verification>({
		status: "pending",
	});
	useEffect(() => {
		let active = true;
		verifyRecoveryLink(code, apiKey).then(
			() => {
				if (active) setVerification({ status: "valid" });
			},
			(error: unknown) => {
				if (active) setVerification({ status: "error", error });
			},
		);
		return () => {
			active = false;
		};
	}, [code, apiKey]);

	const reset = useMutation({
		gcTime: 0,
		mutationFn: (password: string) => resetPassword(code, password),
		onSuccess: () => {
			reset.reset();
			onCompleted();
		},
	});

	if (verification.status === "pending") return <RecoveryLinkLoadingScreen />;
	if (verification.status === "error") {
		const error = verification.error;
		const retryable =
			typeof error === "object" &&
			error !== null &&
			"code" in error &&
			error.code === "auth/network-request-failed";
		return (
			<RecoveryLinkErrorScreen
				error={error}
				onRetry={retryable ? onRetry : undefined}
			/>
		);
	}
	return (
		<RecoveryPasswordScreen
			busy={reset.isPending}
			error={reset.error}
			onSubmit={({ password }) => reset.mutate(password)}
		/>
	);
}
