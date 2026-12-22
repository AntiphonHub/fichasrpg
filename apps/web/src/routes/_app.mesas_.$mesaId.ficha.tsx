import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Navigate } from "@tanstack/react-router";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { authErrorMessage } from "@/features/auth/auth-api";
import {
	BackToMesas,
	mesaPageClass,
} from "@/features/mesas/components/mesa-page";
import { useMesaWorkspace } from "@/features/mesas/contexts/mesa-workspace-context";
import {
	mesaSheetKey,
	useMesaSheet,
} from "@/features/mesas/hooks/use-mesa-sheet";
import { saveMesaSheet } from "@/features/mesas/mesas-api";
import { MesaSheetScreen } from "@/features/mesas/screens/mesa-sheet-screen";

export const Route = createFileRoute("/_app/mesas_/$mesaId/ficha")({
	component: MesaSheetRoute,
});

function MesaSheetRoute() {
	const { user, mesa } = useMesaWorkspace();
	return mesa.masterUid === user.uid ? (
		<Navigate to="/mesas/$mesaId/painel" params={{ mesaId: mesa.id }} replace />
	) : (
		<PlayerSheet key={`${user.uid}:${mesa.id}`} />
	);
}

function PlayerSheet() {
	const { user, mesa } = useMesaWorkspace();
	const client = useQueryClient();
	const [version, setVersion] = useState(0);
	const sheet = useMesaSheet(user, mesa.id);
	const save = useMutation({
		mutationFn: (input: NonNullable<typeof sheet.data>) =>
			saveMesaSheet(user, mesa.id, input),
		onSuccess: async (result) => {
			await client.cancelQueries({ queryKey: mesaSheetKey(user, mesa.id) });
			client.setQueryData(mesaSheetKey(user, mesa.id), result);
		},
	});
	async function reload() {
		const [loaded] = await Promise.all([
			sheet.refetch(),
			client.invalidateQueries({
				queryKey: ["mesa", user.uid, mesa.id],
				exact: true,
			}),
		]);
		if (loaded.isSuccess) {
			save.reset();
			setVersion((current) => current + 1);
		}
	}
	if (!sheet.data)
		return (
			<section className={mesaPageClass}>
				<BackToMesas />
				{sheet.isPending ? (
					<output className="text-sm text-muted-foreground">
						Carregando ficha…
					</output>
				) : (
					<div className="grid justify-items-start gap-3">
						<p role="alert" className="text-sm text-destructive">
							{authErrorMessage(sheet.error)}
						</p>
						<Button
							variant="outline"
							onClick={() => {
								void sheet.refetch();
							}}
						>
							Tentar novamente
						</Button>
					</div>
				)}
			</section>
		);
	return (
		<MesaSheetScreen
			key={version}
			mesa={mesa}
			sheet={sheet.data}
			error={save.error}
			onSave={save.mutateAsync}
			onReload={() => {
				void reload();
			}}
		/>
	);
}
