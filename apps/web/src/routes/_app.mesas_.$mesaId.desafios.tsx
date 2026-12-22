import { createFileRoute } from "@tanstack/react-router";
import { MesaSectionScreen } from "@/features/mesas/screens/mesa-section-screen";

export const Route = createFileRoute("/_app/mesas_/$mesaId/desafios")({
	component: () => (
		<MesaSectionScreen
			title="Desafios"
			empty="O catálogo de criaturas, armadilhas e outros desafios está em preparação."
		/>
	),
});
