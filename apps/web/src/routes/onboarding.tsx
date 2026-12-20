import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Navigate, useNavigate } from "@tanstack/react-router";
import { completeOnboarding } from "@/features/auth/auth-api";
import { useSignOut } from "@/features/auth/hooks/use-auth-actions";
import { useAuthSession } from "@/features/auth/hooks/use-auth-session";
import type { ProfileInput } from "@/features/auth/schemas/auth.schema";
import { OnboardingScreen } from "@/features/auth/screens/onboarding-screen";
import {
	SessionErrorScreen,
	SessionLoadingScreen,
} from "@/features/auth/screens/session-screen";

export const Route = createFileRoute("/onboarding")({
	component: OnboardingRoute,
});

function OnboardingRoute() {
	const { ready, user, session } = useAuthSession();
	const queryClient = useQueryClient();
	const navigate = useNavigate();
	const logout = useSignOut();
	const onboarding = useMutation({
		mutationFn: (input: ProfileInput) => {
			if (!user) throw new Error("Sessão indisponível");
			return completeOnboarding(user, input);
		},
		onSuccess: async (data) => {
			const key = ["auth-session", data.identity.uid];
			await queryClient.cancelQueries({ queryKey: key });
			queryClient.setQueryData(key, data);
			await navigate({ to: "/", replace: true });
		},
	});

	if (!ready) return <SessionLoadingScreen />;
	if (!user) return <Navigate to="/login" replace />;
	if (session.isPending) return <SessionLoadingScreen />;
	if (session.isError)
		return (
			<SessionErrorScreen
				error={logout.error || session.error}
				retrying={session.isFetching}
				onRetry={() => {
					void session.refetch();
				}}
				onSignOut={() => logout.mutate()}
			/>
		);
	if (!session.data.onboardingRequired) return <Navigate to="/" replace />;

	return (
		<OnboardingScreen
			key={user.uid}
			initialValues={{
				displayName: session.data.identity.suggestedDisplayName ?? "",
			}}
			busy={onboarding.isPending}
			signingOut={logout.isPending}
			error={onboarding.error || logout.error}
			onSubmit={(input) => onboarding.mutate(input)}
			onSignOut={() => logout.mutate()}
		/>
	);
}
