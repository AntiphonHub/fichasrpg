import {
	useInfiniteQuery,
	useMutation,
	useQuery,
	useQueryClient,
} from "@tanstack/react-query";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useAuth } from "@/features/auth/contexts/auth-context";
import { CreateMesaForm } from "@/features/mesas/components/create-mesa-form";
import { InviteMesaForm } from "@/features/mesas/components/invite-mesa-form";
import { MesaDialog } from "@/features/mesas/components/mesa-dialog";
import type { MesaListState } from "@/features/mesas/components/mesas-list";
import {
	createMesa,
	listMesas,
	listPresets,
	type MesaApiUser,
	type MesaRole,
	previewInvite,
	requestInvite,
} from "@/features/mesas/mesas-api";
import {
	type CreateMesaInput,
	mesaRoleSchema,
} from "@/features/mesas/schemas/mesas.schema";
import { MesasScreen } from "@/features/mesas/screens/mesas-screen";

export const Route = createFileRoute("/_app/mesas")({
	validateSearch: (search: Record<string, unknown>) => ({
		aba: mesaRoleSchema.safeParse(search.aba).data,
		convite: typeof search.convite === "string" ? search.convite : undefined,
	}),
	component: MesasRoute,
});

function useMesaList(
	user: MesaApiUser,
	role: MesaRole,
	enabled: boolean,
): MesaListState {
	const result = useInfiniteQuery({
		queryKey: ["mesas", user.uid, role],
		queryFn: ({ pageParam, signal }) =>
			listMesas(user, role, pageParam, signal),
		initialPageParam: null as string | null,
		getNextPageParam: (lastPage) => lastPage.nextCursor,
		enabled,
		retry: false,
	});
	return {
		items: result.data?.pages.flatMap((page) => page.mesas) ?? [],
		loading: result.isPending,
		error: result.error,
		hasMore: result.hasNextPage,
		loadingMore: result.isFetchingNextPage,
		onRetry: () => {
			void result.refetch();
		},
		onLoadMore: () => {
			void result.fetchNextPage();
		},
	};
}

function MesasRoute() {
	const { user } = useAuth();
	const { aba, convite } = Route.useSearch();
	const navigate = Route.useNavigate();
	if (!user) return null;
	return (
		<MesasWorkspace
			key={user.uid}
			user={user}
			role={aba ?? "master"}
			inviteCode={convite ?? ""}
			onRoleChange={(role) => {
				void navigate({
					search: (previous) => ({ ...previous, aba: role }),
					replace: true,
				});
			}}
			onClearInvite={() => {
				void navigate({
					search: (previous) => ({ ...previous, convite: undefined }),
					replace: true,
				});
			}}
		/>
	);
}

function MesasWorkspace({
	user,
	role,
	inviteCode,
	onRoleChange,
	onClearInvite,
}: {
	user: MesaApiUser;
	role: MesaRole;
	inviteCode: string;
	onRoleChange: (role: MesaRole) => void;
	onClearInvite: () => void;
}) {
	const queryClient = useQueryClient();
	const navigate = useNavigate();
	const [view, setView] = useState<"create" | "invite" | null>(null);
	const [notice, setNotice] = useState("");
	const [submittedCode, setSubmittedCode] = useState("");
	const master = useMesaList(user, "master", role === "master");
	const player = useMesaList(user, "player", role === "player");
	const presets = useQuery({
		queryKey: ["sistemas", user.uid, "presets"],
		queryFn: ({ signal }) => listPresets(user, signal),
		enabled: view === "create",
		retry: false,
		staleTime: 60_000,
	});
	const creation = useMutation({
		mutationFn: (input: CreateMesaInput) => createMesa(user, input),
		onSuccess: (mesa) => {
			void queryClient.invalidateQueries({
				queryKey: ["mesas", user.uid, "master"],
			});
			setView(null);
			void navigate({ to: "/mesas/$mesaId", params: { mesaId: mesa.id } });
		},
	});
	const preview = useMutation({
		mutationFn: (code: string) => previewInvite(user, code),
		onSuccess: (_mesa, code) => setSubmittedCode(code),
	});
	const participation = useMutation({
		mutationFn: () => requestInvite(user, submittedCode),
		onSuccess: () => {
			setView(null);
			if (inviteCode) onClearInvite();
			setNotice("Pedido enviado. Aguarde a aprovação de quem mestra a mesa.");
		},
	});
	const open = (type: "create" | "invite") => {
		creation.reset();
		preview.reset();
		participation.reset();
		setNotice("");
		setSubmittedCode("");
		setView(type);
	};
	const close = () => {
		preview.reset();
		participation.reset();
		setView(null);
		if (inviteCode) onClearInvite();
	};
	if (view === "create") {
		return (
			<CreateMesaForm
				user={user}
				presets={presets.data ?? []}
				loadingPresets={presets.isFetching && !presets.data}
				presetError={presets.isError}
				busy={creation.isPending}
				error={creation.error}
				onRetryPresets={() => {
					void presets.refetch();
				}}
				onSubmit={creation.mutate}
				onClose={close}
			/>
		);
	}
	return (
		<>
			<MesasScreen
				user={user}
				role={role}
				lists={{ master, player }}
				notice={notice}
				onRoleChange={onRoleChange}
				onCreate={() => open("create")}
				onInvite={() => open("invite")}
			/>
			{(view === "invite" || inviteCode) && (
				<MesaDialog
					title="Entrar por convite"
					onClose={close}
					busy={preview.isPending || participation.isPending}
				>
					<InviteMesaForm
						initialCode={inviteCode}
						preview={preview.data}
						busy={preview.isPending || participation.isPending}
						error={participation.error ?? preview.error}
						onPreview={(code) => {
							participation.reset();
							preview.mutate(code);
						}}
						onRequest={() => participation.mutate()}
						onBack={() => {
							preview.reset();
							participation.reset();
							setSubmittedCode("");
						}}
					/>
				</MesaDialog>
			)}
		</>
	);
}
