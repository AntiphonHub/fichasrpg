import { createFileRoute, Navigate } from "@tanstack/react-router";
import { useSignOut } from "@/features/auth/hooks/use-auth-actions";
import { useAuthSession } from "@/features/auth/hooks/use-auth-session";
import {
	SessionErrorScreen,
	SessionLoadingScreen,
	SessionScreen,
} from "@/features/auth/screens/session-screen";

export const Route = createFileRoute("/")({ component: Home });

function Home() {
	const { user, ready, session } = useAuthSession();
	const logout = useSignOut();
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
	if (session.data.onboardingRequired || !session.data.profile)
		return <Navigate to="/onboarding" replace />;
	return (
		<SessionScreen
			profile={session.data.profile}
			signingOut={logout.isPending}
			error={logout.error}
			onSignOut={() => logout.mutate()}
		/>
	);
}
