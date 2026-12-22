import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { AuthApiError } from "@/features/auth/auth-api";
import { useMesaWorkspace } from "@/features/mesas/contexts/mesa-workspace-context";
import { useMesaRoster } from "@/features/mesas/hooks/use-mesa-roster";
import {
	cancelMesaInvite,
	decideMesaRequest,
	getMesaInviteLink,
	type MesaApiUser,
	type MesaDetails,
	sendMesaInvite,
	setMesaInviteLink,
} from "@/features/mesas/mesas-api";
import { MesaManagementScreen } from "@/features/mesas/screens/mesa-management-screen";

export const Route = createFileRoute("/_app/mesas_/$mesaId/")({
	component: MesaDetailsRoute,
});

function MesaDetailsRoute() {
	const { user, mesa } = useMesaWorkspace();
	return (
		<MesaManagement key={`${user.uid}:${mesa.id}`} user={user} mesa={mesa} />
	);
}

function MesaManagement({
	user,
	mesa,
}: {
	user: MesaApiUser;
	mesa: MesaDetails;
}) {
	const client = useQueryClient();
	const [notice, setNotice] = useState("");
	const id = mesa.id;
	const canManage = mesa.masterUid === user.uid;
	const players = useMesaRoster(user, id, "jogadores");
	const requests = useMesaRoster(user, id, "solicitacoes", canManage);
	const invites = useMesaRoster(user, id, "convites", canManage);
	const key = ["mesa", user.uid, id];
	const linkKey = [...key, "link-convite"];
	const link = useQuery({
		queryKey: linkKey,
		queryFn: ({ signal }) => getMesaInviteLink(user, id, signal),
		enabled: canManage && mesa.visibility === "private",
		retry: false,
	});

	const decision = useMutation({
		mutationFn: ({
			uid,
			decision,
		}: {
			uid: string;
			decision: "approve" | "reject";
		}) => decideMesaRequest(user, id, uid, decision),
		onSuccess: (_result, { decision }) => {
			setNotice(
				decision === "approve"
					? "Pedido aprovado. O jogador entrou na mesa."
					: "Pedido recusado.",
			);
		},
		onSettled: () =>
			Promise.all([
				client.invalidateQueries({ queryKey: [...key, "solicitacoes"] }),
				client.invalidateQueries({ queryKey: [...key, "jogadores"] }),
				client.invalidateQueries({ queryKey: [...key, "convites"] }),
			]),
	});
	const invite = useMutation({
		mutationFn: (action: { username: string } | { uid: string }) =>
			"username" in action
				? sendMesaInvite(user, id, action.username)
				: cancelMesaInvite(user, id, action.uid),
		onSuccess: (_result, action) => {
			setNotice(
				"username" in action
					? `Convite para @${action.username} enviado.`
					: "Convite cancelado.",
			);
		},
		onSettled: async (_result, error) => {
			await Promise.all([
				client.invalidateQueries({ queryKey: [...key, "convites"] }),
				error instanceof AuthApiError && error.code === "JOIN_REQUEST_PENDING"
					? client.invalidateQueries({ queryKey: [...key, "solicitacoes"] })
					: undefined,
			]);
		},
	});
	const changeLink = useMutation({
		mutationFn: (enabled: boolean) => setMesaInviteLink(user, id, enabled),
		onSuccess: async (result) => {
			await client.cancelQueries({ queryKey: linkKey });
			client.setQueryData(linkKey, result);
			setNotice(
				result.url ? "Link de convite criado." : "Link de convite revogado.",
			);
		},
	});

	return (
		<MesaManagementScreen
			user={user}
			mesa={mesa}
			notice={notice}
			players={players}
			requests={requests}
			invites={invites}
			link={link}
			decisionBusy={decision.isPending}
			decisionError={decision.error}
			onDecide={(uid, next) => {
				setNotice("");
				decision.mutate({ uid, decision: next });
			}}
			inviteBusy={invite.isPending}
			inviteError={invite.error}
			onInvite={async (username) => {
				setNotice("");
				await invite.mutateAsync({ username });
			}}
			onCancelInvite={(uid) => {
				setNotice("");
				invite.mutate({ uid });
			}}
			linkBusy={changeLink.isPending}
			linkError={changeLink.error}
			onChangeLink={(enabled) => {
				setNotice("");
				changeLink.mutate(enabled);
			}}
		/>
	);
}
