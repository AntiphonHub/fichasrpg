import { createFileRoute } from "@tanstack/react-router";
import { MesaSectionScreen } from "@/features/mesas/screens/mesa-section-screen";

export const Route = createFileRoute("/_app/mesas_/$mesaId/itens")({
	component: () => (
		<MesaSectionScreen
			title="Itens"
			empty="O catálogo de itens da mesa está em preparação."
		/>
	),
});
