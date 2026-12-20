import { useMutation } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import {
	completePasswordRecovery,
	requestPasswordRecovery,
	verifyPasswordRecoveryCode,
} from "@/features/auth/password-recovery";
import {
	RecoveryCodeScreen,
	RecoveryEmailScreen,
	RecoveryPasswordScreen,
	RecoverySuccessScreen,
} from "@/features/auth/screens/password-recovery-screen";

export const Route = createFileRoute("/recuperar-senha")({
	component: PasswordRecoveryRoute,
});

type Step =
	| { kind: "email"; email: string }
	| { kind: "code"; email: string; requestId: string; resendAt: number }
	| { kind: "password"; email: string; requestId: string; resetToken: string }
	| { kind: "success" };

function PasswordRecoveryRoute() {
	const [step, setStep] = useState<Step>({ kind: "email", email: "" });
	const sendEmail = useMutation({
		gcTime: 0,
		mutationFn: requestPasswordRecovery,
		onSuccess: (result, email) => {
			setStep({
				kind: "code",
				email,
				requestId: result.requestId,
				resendAt: Date.now() + result.resendAfter * 1000,
			});
			sendEmail.reset();
		},
	});
	const verify = useMutation({
		gcTime: 0,
		mutationFn: ({
			email,
			requestId,
			code,
		}: {
			email: string;
			requestId: string;
			code: string;
		}) => verifyPasswordRecoveryCode(email, requestId, code),
		onSuccess: ({ resetToken }, { email, requestId }) => {
			setStep({ kind: "password", email, requestId, resetToken });
			verify.reset();
		},
	});
	const reset = useMutation({
		gcTime: 0,
		mutationFn: ({
			email,
			requestId,
			resetToken,
			password,
		}: {
			email: string;
			requestId: string;
			resetToken: string;
			password: string;
		}) => completePasswordRecovery(email, requestId, resetToken, password),
		onSuccess: () => {
			setStep({ kind: "success" });
			reset.reset();
		},
	});

	const restart = (email: string) => {
		sendEmail.reset();
		verify.reset();
		reset.reset();
		setStep({ kind: "email", email });
	};

	switch (step.kind) {
		case "email":
			return (
				<RecoveryEmailScreen
					initialEmail={step.email}
					busy={sendEmail.isPending}
					error={sendEmail.error}
					onSubmit={({ email }) => sendEmail.mutate(email)}
				/>
			);
		case "code":
			return (
				<RecoveryCodeScreen
					key={step.requestId}
					busy={verify.isPending}
					resendBusy={sendEmail.isPending}
					resendAt={step.resendAt}
					error={verify.error || sendEmail.error}
					onSubmit={({ code }) => {
						sendEmail.reset();
						verify.mutate({
							email: step.email,
							requestId: step.requestId,
							code,
						});
					}}
					onResend={() => {
						verify.reset();
						sendEmail.mutate(step.email);
					}}
					onRestart={() => restart(step.email)}
				/>
			);
		case "password":
			return (
				<RecoveryPasswordScreen
					busy={reset.isPending}
					error={reset.error}
					onSubmit={({ password }) =>
						reset.mutate({
							email: step.email,
							requestId: step.requestId,
							resetToken: step.resetToken,
							password,
						})
					}
					onRestart={() => restart(step.email)}
				/>
			);
		case "success":
			return <RecoverySuccessScreen />;
	}
}
