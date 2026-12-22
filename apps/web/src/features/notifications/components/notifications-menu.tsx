import { AnimateIcon } from "@animate-ui/react/icons";
import {
	type InfiniteData,
	useInfiniteQuery,
	useMutation,
	useQueryClient,
} from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { ArrowUpRight, Check } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { useId, useRef, useState } from "react";
import { Bell } from "@/components/animate-ui/icons/bell";
import { Button } from "@/components/ui/button";
import { authErrorMessage } from "@/features/auth/auth-api";
import {
	type AppNotification,
	listNotifications,
	markNotificationRead,
	type NotificationType,
	type NotificationUser,
} from "../notifications-api";
import { NotificationMesaInvite } from "./notification-mesa-invite";

const MotionButton = motion.create(Button);
const relativeTime = new Intl.RelativeTimeFormat("pt-BR", {
	style: "short",
	numeric: "always",
});

function notificationAge(createdAt: string, now: number) {
	const minutes = Math.floor((now - Date.parse(createdAt)) / 60_000);
	if (!Number.isFinite(minutes) || minutes < 1) return "há alguns segundos";
	if (minutes < 60) return relativeTime.format(-minutes, "minute");
	if (minutes < 1440)
		return relativeTime.format(-Math.floor(minutes / 60), "hour");
	return relativeTime.format(-Math.floor(minutes / 1440), "day");
}
const titles: Record<NotificationType, string> = {
	mesa_invite_received: "Convite recebido",
	mesa_invite_accepted: "Convite aceito",
	mesa_invite_declined: "Convite recusado",
	mesa_invite_cancelled: "Convite cancelado",
	mesa_join_requested: "Novo pedido de entrada",
	mesa_join_approved: "Pedido aprovado",
	mesa_join_rejected: "Pedido recusado",
};
const masterActions = new Set<NotificationType>([
	"mesa_join_requested",
	"mesa_invite_accepted",
	"mesa_invite_declined",
]);

export function NotificationsMenu({ user }: { user: NotificationUser }) {
	const id = useId();
	const popover = useRef<HTMLElement>(null);
	const [expanded, setExpanded] = useState<string | null>(null);
	const reducedMotion = useReducedMotion();
	const client = useQueryClient();
	const key = ["notifications", user.uid];
	const feed = useInfiniteQuery({
		queryKey: key,
		queryFn: ({ pageParam, signal }) =>
			listNotifications(user, pageParam, signal),
		initialPageParam: null as string | null,
		getNextPageParam: (page) => page.nextCursor,
		refetchInterval: 30_000,
		retry: false,
	});
	const read = useMutation({
		mutationFn: (notificationId: string) =>
			markNotificationRead(user, notificationId),
		onSuccess: async (result) => {
			await client.cancelQueries({ queryKey: key });
			client.setQueryData<
				InfiniteData<Awaited<ReturnType<typeof listNotifications>>>
			>(
				key,
				(previous) =>
					previous && {
						...previous,
						pages: previous.pages.map((page) => ({
							...page,
							notifications: page.notifications.map((item) =>
								item.id === result.id ? result : item,
							),
						})),
					},
			);
		},
	});
	const notifications =
		feed.data?.pages.flatMap((page) => page.notifications) ?? [];
	const hasUnread = notifications.some((item) => !item.readAt);
	function markRead(item: AppNotification) {
		if (!item.readAt) read.mutate(item.id);
	}

	return (
		<>
			<div className="relative">
				<AnimateIcon animateOnHover={!reducedMotion} asChild>
					<MotionButton
						type="button"
						variant="ghost"
						className="size-11 rounded-xl px-0 hover:bg-transparent [&_svg]:size-5"
						whileTap={reducedMotion ? undefined : { scale: 0.92 }}
						aria-label={hasUnread ? "Notificações não lidas" : "Notificações"}
						title="Notificações"
						popoverTarget={id}
					>
						<Bell aria-hidden="true" />
					</MotionButton>
				</AnimateIcon>
				{hasUnread && (
					<span
						aria-hidden="true"
						className="pointer-events-none absolute top-2 right-2 size-2 rounded-full bg-[light-dark(#a65e69,#cb929b)]"
					/>
				)}
			</div>
			<section
				ref={popover}
				id={id}
				popover="auto"
				aria-labelledby={`${id}-title`}
				className="app-header-popover app-notifications-popover rounded-xl border border-border bg-app-surface p-4 text-foreground shadow-lg"
				onToggle={(event) => {
					if (event.newState === "open" && !feed.isFetching)
						void feed.refetch();
				}}
			>
				<h2 id={`${id}-title`} className="text-base font-semibold">
					Notificações
				</h2>
				{feed.isPending && (
					<output className="mt-3 block text-sm text-muted-foreground">
						Carregando notificações…
					</output>
				)}
				{!feed.isPending && !feed.error && notifications.length === 0 && (
					<p className="mt-3 text-sm text-muted-foreground">
						Nenhuma notificação por enquanto.
					</p>
				)}
				{notifications.length > 0 && (
					<ul className="mt-3 grid gap-2.5">
						{notifications.map((item) => (
							<li
								key={item.id}
								className="grid gap-2 rounded-xl border border-border bg-background px-3 pt-3 pb-2.5"
							>
								<div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-1">
									<p className="flex items-center gap-1.5 text-sm font-semibold">
										{!item.readAt && (
											<span
												aria-hidden="true"
												className="size-1.5 shrink-0 rounded-full bg-[light-dark(#a65e69,#cb929b)]"
											/>
										)}
										{titles[item.type]}
									</p>
									<time
										dateTime={item.createdAt}
										className="shrink-0 text-xs whitespace-nowrap text-muted-foreground"
									>
										{notificationAge(item.createdAt, feed.dataUpdatedAt)}
									</time>
								</div>
								<div className="flex items-center justify-between gap-2">
									<div className="grid min-w-0 gap-0.5">
										<p className="wrap-break-word text-sm">{item.mesaName}</p>
										{item.actorUsername && (
											<p className="wrap-break-word text-xs text-muted-foreground">
												@{item.actorUsername}
											</p>
										)}
									</div>
									{!item.readAt && (
										<Button
											type="button"
											variant="ghost"
											className="size-8 shrink-0 p-0"
											aria-label={`Marcar como lida: ${titles[item.type]}`}
											title="Marcar como lida"
											onClick={() => markRead(item)}
											disabled={read.isPending && read.variables === item.id}
										>
											<Check aria-hidden="true" />
										</Button>
									)}
								</div>
								{masterActions.has(item.type) && (
									<Button
										asChild
										variant="ghost"
										className="h-8 justify-self-start px-2"
									>
										<Link
											to="/mesas/$mesaId"
											params={{ mesaId: item.mesaId }}
											onClick={() => {
												markRead(item);
												popover.current?.hidePopover();
											}}
										>
											{item.type === "mesa_join_requested"
												? "Ver pedidos"
												: "Ver detalhes"}{" "}
											<ArrowUpRight aria-hidden="true" />
										</Link>
									</Button>
								)}
								{item.type === "mesa_invite_received" && (
									<>
										<Button
											type="button"
											variant="ghost"
											className="h-8 justify-self-start px-2"
											aria-expanded={expanded === item.id}
											onClick={() => {
												markRead(item);
												setExpanded(expanded === item.id ? null : item.id);
											}}
										>
											{expanded === item.id ? "Ocultar convite" : "Ver convite"}
										</Button>
										{expanded === item.id && (
											<NotificationMesaInvite
												user={user}
												mesaId={item.mesaId}
											/>
										)}
									</>
								)}
							</li>
						))}
					</ul>
				)}
				{(feed.error || read.error) && (
					<p role="alert" className="mt-3 text-sm text-destructive">
						{authErrorMessage(feed.error || read.error)}
					</p>
				)}
				{feed.error && (
					<Button
						variant="ghost"
						className="mt-2 h-8 px-2"
						onClick={() => {
							void feed.refetch();
						}}
					>
						Tentar novamente
					</Button>
				)}
				{feed.hasNextPage && (
					<Button
						variant="outline"
						className="mt-2 h-9 w-full"
						disabled={feed.isFetching}
						onClick={() => {
							void feed.fetchNextPage();
						}}
					>
						{feed.isFetchingNextPage ? "Carregando…" : "Mais notificações"}
					</Button>
				)}
			</section>
		</>
	);
}
