import { createFileRoute, Outlet } from "@tanstack/react-router";
import { useAuth } from "@/features/auth/contexts/auth-context";
import { MesaWorkspaceContext } from "@/features/mesas/contexts/mesa-workspace-context";
import { useMesaDetails } from "@/features/mesas/hooks/use-mesa-details";
import { MesaMasterState } from "@/features/mesas/screens/mesa-management-screen";

export const Route = createFileRoute("/_app/mesas_/$mesaId")({
	component: MesaRoute,
});

function MesaRoute() {
	const { mesaId } = Route.useParams();
	const { user } = useAuth();
	const mesa = useMesaDetails(user, mesaId);

	if (!user) return null;
	if (mesa.isError || !mesa.data)
		return (
			<MesaMasterState
				loading={mesa.isPending}
				error={mesa.error}
				onRetry={() => {
					void mesa.refetch();
				}}
			/>
		);
	return (
		<MesaWorkspaceContext.Provider value={{ user, mesa: mesa.data }}>
			<Outlet />
		</MesaWorkspaceContext.Provider>
	);
}
