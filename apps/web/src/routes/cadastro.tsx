import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Navigate, useNavigate } from "@tanstack/react-router";
import { createUserWithEmailAndPassword, type User } from "firebase/auth";
import { useState } from "react";
import { requireFirebaseAuth } from "@/config/firebase";
import { completeOnboarding } from "@/features/auth/auth-api";
import { useAuth } from "@/features/auth/contexts/auth-context";
import {
	useGoogleSignIn,
	useSignOut,
} from "@/features/auth/hooks/use-auth-actions";
import type {
	ProfileInput,
	RegistrationInput,
} from "@/features/auth/schemas/auth.schema";
import { OnboardingScreen } from "@/features/auth/screens/onboarding-screen";
import { RegistrationScreen } from "@/features/auth/screens/registration-screen";
import { SessionLoadingScreen } from "@/features/auth/screens/session-screen";
import type { Session } from "@/features/auth/types/auth";

export const Route = createFileRoute("/cadastro")({
	component: RegistrationRoute,
});

function RegistrationRoute() {
	const { user, ready } = useAuth();
	const navigate = useNavigate();
	const queryClient = useQueryClient();
	const google = useGoogleSignIn();
	const logout = useSignOut();
	const [draft, setDraft] = useState<{
		user: User;
		profile: ProfileInput;
	} | null>(null);

	const finish = async (session: Session) => {
		const key = ["auth-session", session.identity.uid];
		await queryClient.cancelQueries({ queryKey: key });
		queryClient.setQueryData(key, session);
		await navigate({ to: "/", replace: true });
	};

	const registration = useMutation({
		gcTime: 0,
		mutationFn: async ({ email, password, ...profile }: RegistrationInput) => {
			const credential = await createUserWithEmailAndPassword(
				requireFirebaseAuth(),
				email,
				password,
			);
			setDraft({ user: credential.user, profile });
			return completeOnboarding(credential.user, profile);
		},
		onSuccess: finish,
	});

	const resume = useMutation({
		mutationFn: (profile: ProfileInput) => {
			if (!draft || requireFirebaseAuth().currentUser?.uid !== draft.user.uid)
				throw new Error("Sessão indisponível");
			return completeOnboarding(draft.user, profile);
		},
		onSuccess: finish,
	});

	if (!ready) return <SessionLoadingScreen />;
	if (draft && registration.isError && user?.uid === draft.user.uid) {
		return (
			<OnboardingScreen
				initialValues={draft.profile}
				busy={resume.isPending}
				signingOut={logout.isPending}
				error={
					logout.error ||
					resume.error ||
					(resume.isIdle ? registration.error : null)
				}
				onSubmit={(profile) => resume.mutate(profile)}
				onSignOut={() => logout.mutate()}
			/>
		);
	}
	if (user && !registration.isPending && !google.isPending)
		return <Navigate to="/" replace />;
	return (
		<RegistrationScreen
			busy={registration.isPending}
			googleBusy={google.isPending}
			error={registration.error || google.error}
			onSubmit={(data) => {
				google.reset();
				registration.mutate(data);
			}}
			onGoogle={() => {
				registration.reset();
				google.mutate();
			}}
		/>
	);
}
