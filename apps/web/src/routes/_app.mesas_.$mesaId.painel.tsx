import { createFileRoute } from "@tanstack/react-router";
import { useMesaWorkspace } from "@/features/mesas/contexts/mesa-workspace-context";
import { useMesaRoster } from "@/features/mesas/hooks/use-mesa-roster";
import { useMesaSheet } from "@/features/mesas/hooks/use-mesa-sheet";
import { MesaSessionScreen } from "@/features/mesas/screens/mesa-session-screen";

export const Route = createFileRoute("/_app/mesas_/$mesaId/painel")({
	component: MesaSessionRoute,
});

function MesaSessionRoute() {
	const { user, mesa } = useMesaWorkspace();
	const players = useMesaRoster(user, mesa.id, "jogadores");
	const isPlayer = mesa.masterUid !== user.uid;
	const sheet = useMesaSheet(user, mesa.id, isPlayer);
	return (
		<MesaSessionScreen
			mesa={mesa}
			players={players}
			isPlayer={isPlayer}
			sheet={isPlayer && !sheet.isError ? sheet.data : undefined}
			sheetLoading={isPlayer && sheet.isPending}
		/>
	);
}
