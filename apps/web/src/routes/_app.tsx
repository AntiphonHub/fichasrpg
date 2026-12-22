import {
	createFileRoute,
	Navigate,
	Outlet,
	useMatch,
	useMatches,
} from "@tanstack/react-router";
import { AppShell } from "@/features/app-shell/components/app-shell";
import {
	mesaSidebarItems,
	sidebarItems,
} from "@/features/app-shell/sidebar-items";
import { useSignOut } from "@/features/auth/hooks/use-auth-actions";
import { useAuthSession } from "@/features/auth/hooks/use-auth-session";
import {
	SessionErrorScreen,
	SessionLoadingScreen,
} from "@/features/auth/screens/session-screen";
import { useMesaDetails } from "@/features/mesas/hooks/use-mesa-details";
export const Route = createFileRoute("/_app")({ component: AuthenticatedApp });

function AuthenticatedApp() {
	const currentPath = useMatches({
		select: (matches) => matches.at(-1)?.fullPath.replace(/\/$/, "") || "/",
	});
	const mesaMatch = useMatch({
		from: "/_app/mesas_/$mesaId",
		shouldThrow: false,
	});
	const { user, ready, session } = useAuthSession();
	const mesa = useMesaDetails(
		session.data?.profile ? user : null,
		mesaMatch?.params.mesaId,
	);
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
	const navigationItems = mesaMatch
		? mesaSidebarItems(
				mesaMatch.params.mesaId,
				mesa.data && !mesa.isError
					? mesa.data.masterUid === user.uid
						? "master"
						: "player"
					: undefined,
			)
		: sidebarItems;
	const currentItem = navigationItems.find(
		(item) => item.link?.to === currentPath,
	);
	return (
		<AppShell
			title={currentItem?.label ?? "Início"}
			isHome={currentPath === "/"}
			showPageTitle={currentPath !== "/mesas/$mesaId"}
			navigationItems={navigationItems}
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
