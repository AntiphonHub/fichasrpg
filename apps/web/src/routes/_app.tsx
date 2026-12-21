import {
	createFileRoute,
	Navigate,
	Outlet,
	useLocation,
} from "@tanstack/react-router";
import { AppShell } from "@/features/app-shell/components/app-shell";
import { sidebarItems } from "@/features/app-shell/sidebar-items";
import { useSignOut } from "@/features/auth/hooks/use-auth-actions";
import { useAuthSession } from "@/features/auth/hooks/use-auth-session";
import {
	SessionErrorScreen,
	SessionLoadingScreen,
} from "@/features/auth/screens/session-screen";
export const Route = createFileRoute("/_app")({ component: AuthenticatedApp });

function AuthenticatedApp() {
	const pathname = useLocation({ select: (location) => location.pathname });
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
	const currentPath = pathname.replace(/\/$/, "") || "/";
	const currentItem = sidebarItems.find((item) => item.to === currentPath);
	return (
		<AppShell
			title={currentItem?.label ?? "Início"}
			account={{
				profile: session.data.profile,
				photoUrl: user.photoURL,
				onSignOut: () => logout.mutate(),
				signingOut: logout.isPending,
				signOutError: logout.error,
			}}
		>
			<Outlet />
		</AppShell>
	);
}
