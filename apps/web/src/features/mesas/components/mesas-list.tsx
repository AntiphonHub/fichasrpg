import { Link } from "@tanstack/react-router";
import {
	ArrowUpRight,
	CalendarDays,
	Dice5,
	Globe2,
	KeyRound,
	LockKeyhole,
	Plus,
} from "lucide-react";
import { memo } from "react";
import { Button } from "@/components/ui/button";
import { authErrorMessage } from "@/features/auth/auth-api";
import { useCoverImage } from "../hooks/use-cover-image";
import type { MesaApiUser, MesaRole, MesaSummary } from "../mesas-api";

export type MesaListState = {
	items: MesaSummary[];
	loading: boolean;
	error: unknown;
	hasMore: boolean;
	loadingMore: boolean;
	onRetry: () => void;
	onLoadMore: () => void;
};

const grid = "grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3";

export function MesasList({
	list,
	role,
	user,
	onEmptyAction,
}: {
	list: MesaListState;
	role: MesaRole;
	user: MesaApiUser;
	onEmptyAction: () => void;
}) {
	const isMaster = role === "master";
	if (list.loading) return <MesasSkeleton />;
	if (list.error != null && !list.items.length)
		return (
			<div
				className="grid min-h-56 place-content-center justify-items-center gap-3 rounded-2xl border border-border bg-background p-6 text-center"
				role="alert"
			>
				<h3 className="font-semibold">Não foi possível carregar as mesas</h3>
				<p className="text-sm text-muted-foreground">
					{authErrorMessage(list.error)}
				</p>
				<Button type="button" variant="outline" onClick={list.onRetry}>
					Tentar novamente
				</Button>
			</div>
		);
	if (!list.items.length)
		return (
			<div className="grid min-h-61 place-content-center justify-items-center gap-3 rounded-2xl border border-dashed border-input bg-background px-5 py-9 text-center">
				<Dice5
					className="mb-1 size-8 text-muted-foreground"
					strokeWidth={1.45}
					aria-hidden="true"
				/>
				<h3 className="text-base font-semibold">
					{isMaster
						? "Você ainda não criou uma mesa"
						: "Você ainda não participa de uma mesa"}
				</h3>
				<Button
					type="button"
					variant="outline"
					className="mt-1"
					onClick={onEmptyAction}
				>
					{isMaster ? (
						<Plus aria-hidden="true" />
					) : (
						<KeyRound aria-hidden="true" />
					)}
					{isMaster ? "Criar mesa" : "Inserir código"}
				</Button>
			</div>
		);
	return (
		<div className="grid gap-5">
			<ul className={grid} aria-busy={list.loadingMore}>
				{list.items.map((mesa) => (
					<MesaCard key={mesa.id} mesa={mesa} user={user} />
				))}
			</ul>
			{list.error != null && (
				<p className="text-sm text-destructive" role="alert">
					{authErrorMessage(list.error)}
				</p>
			)}
			{list.hasMore && (
				<Button
					type="button"
					variant="outline"
					className="justify-self-center"
					disabled={list.loadingMore}
					onClick={list.onLoadMore}
				>
					{list.loadingMore ? "Carregando…" : "Carregar mais"}
				</Button>
			)}
		</div>
	);
}

function MesasSkeleton() {
	return (
		<div>
			<output className="sr-only">Carregando mesas</output>
			<div className={grid} aria-hidden="true" aria-busy="true">
				{[0, 1, 2].map((item) => (
					<div
						key={item}
						className="overflow-hidden rounded-2xl border border-border bg-background motion-safe:animate-pulse"
					>
						<div className="aspect-21/9 bg-accent" />
						<div className="grid gap-3 p-4">
							<div className="h-3 w-24 rounded bg-accent" />
							<div className="h-5 w-2/3 rounded bg-accent" />
							<div className="h-3 w-5/6 rounded bg-accent" />
						</div>
					</div>
				))}
			</div>
		</div>
	);
}

const MesaCard = memo(function MesaCard({
	mesa,
	user,
}: {
	mesa: MesaSummary;
	user: MesaApiUser;
}) {
	const imageUrl = useCoverImage(user, mesa.coverImageUrl);
	const Visibility = mesa.visibility === "private" ? LockKeyhole : Globe2;
	return (
		<li className="relative min-w-0 overflow-hidden rounded-2xl border border-border bg-background has-[a:hover]:border-input has-[a:focus-visible]:ring-2 has-[a:focus-visible]:ring-ring">
			<div className="relative grid aspect-21/9 place-items-center overflow-hidden bg-accent text-muted-foreground">
				{imageUrl ? (
					<img
						src={imageUrl}
						alt=""
						className="absolute inset-0 size-full object-cover"
					/>
				) : (
					<Dice5
						className="size-9 opacity-65"
						strokeWidth={1.2}
						aria-hidden="true"
					/>
				)}
			</div>
			<div className="grid gap-2 p-4">
				<div className="flex min-w-0 items-center justify-between gap-3 text-xs text-muted-foreground">
					<p className="truncate">{mesa.systemName}</p>
					<span className="inline-flex shrink-0 items-center gap-1">
						<Visibility aria-hidden="true" className="size-3.5" />
						{mesa.visibility === "private" ? "Privada" : "Pública"}
					</span>
				</div>
				<h3 className="wrap-break-word font-semibold leading-tight">
					<Link
						to="/mesas/$mesaId"
						params={{ mesaId: mesa.id }}
						className="flex items-start justify-between gap-2 outline-none after:absolute after:inset-0"
					>
						{mesa.name}
						<ArrowUpRight
							aria-hidden="true"
							className="size-4 shrink-0 text-muted-foreground"
						/>
					</Link>
				</h3>
				{mesa.description && (
					<p className="line-clamp-2 wrap-break-word text-sm leading-relaxed text-muted-foreground">
						{mesa.description}
					</p>
				)}
				{mesa.schedule && (
					<p className="flex items-center gap-2 text-xs text-muted-foreground">
						<CalendarDays aria-hidden="true" className="size-4 shrink-0" />
						<span>
							{new Date(
								`${mesa.schedule.startDate}T12:00:00`,
							).toLocaleDateString("pt-BR")}{" "}
							às {mesa.schedule.time} · {mesa.schedule.timeZone}
						</span>
					</p>
				)}
			</div>
		</li>
	);
});
