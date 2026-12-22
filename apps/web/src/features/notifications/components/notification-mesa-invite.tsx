import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { authErrorMessage } from "@/features/auth/auth-api";
import { MesaInvitePreview } from "@/features/mesas/components/invite-mesa-form";
import {
	getReceivedMesaInvite,
	type MesaReceivedInvite,
	respondToMesaInvite,
} from "@/features/mesas/mesas-api";
import type { NotificationUser } from "../notifications-api";

export function NotificationMesaInvite({
	user,
	mesaId,
}: {
	user: NotificationUser;
	mesaId: string;
}) {
	const client = useQueryClient();
	const key = ["mesa-invite", user.uid, mesaId];
	const invite = useQuery({
		queryKey: key,
		queryFn: ({ signal }) => getReceivedMesaInvite(user, mesaId, signal),
		retry: false,
	});
	const response = useMutation({
		mutationFn: (decision: "accept" | "decline") =>
			respondToMesaInvite(user, mesaId, decision),
		onSuccess: async (updated) => {
			await client.cancelQueries({ queryKey: key });
			client.setQueryData<MesaReceivedInvite>(
				key,
				(previous) => previous && { ...previous, invite: updated },
			);
			if (updated.status === "accepted")
				await client.invalidateQueries({
					queryKey: ["mesas", user.uid, "player"],
				});
		},
	});

	if (invite.isPending)
		return (
			<output className="text-sm text-muted-foreground">
				Carregando convite…
			</output>
		);
	if (!invite.data)
		return (
			<div className="grid gap-2">
				<p role="alert" className="text-sm text-destructive">
					{authErrorMessage(invite.error)}
				</p>
				<Button
					variant="ghost"
					className="h-8 justify-self-start px-2"
					onClick={() => {
						void invite.refetch();
					}}
				>
					Recarregar convite
				</Button>
			</div>
		);
	const status = invite.data.invite.status;
	if (status !== "pending")
		return (
			<output className="text-sm text-muted-foreground">
				{status === "accepted"
					? "Convite aceito."
					: status === "declined"
						? "Convite recusado."
						: "Convite encerrado."}
			</output>
		);
	return (
		<div className="grid gap-2.5">
			<MesaInvitePreview preview={invite.data.mesa} />
			<div className="flex flex-wrap gap-2">
				<Button
					variant="ghost"
					className="h-9 px-3"
					disabled={response.isPending}
					onClick={() => response.mutate("decline")}
				>
					Recusar convite
				</Button>
				<Button
					variant="outline"
					className="h-9 px-3"
					disabled={response.isPending}
					onClick={() => response.mutate("accept")}
				>
					Aceitar convite
				</Button>
			</div>
			{response.error && (
				<p role="alert" className="text-sm text-destructive">
					{authErrorMessage(response.error)}
				</p>
			)}
		</div>
	);
}
