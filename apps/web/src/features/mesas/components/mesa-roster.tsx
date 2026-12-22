import type {
	InfiniteData,
	UseInfiniteQueryResult,
} from "@tanstack/react-query";
import { UserRound } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { authErrorMessage } from "@/features/auth/auth-api";
import type { MesaPlayer, MesaRows } from "../mesas-api";

export type MesaRosterQuery<T> = Pick<
	UseInfiniteQueryResult<InfiniteData<MesaRows<T>>>,
	| "data"
	| "isPending"
	| "error"
	| "hasNextPage"
	| "isFetchingNextPage"
	| "fetchNextPage"
	| "refetch"
>;

export function MesaRoster<T extends { uid: string }>({
	query,
	empty,
	render,
	cards = false,
}: {
	query: MesaRosterQuery<T>;
	empty: string;
	render: (item: T) => ReactNode;
	cards?: boolean;
}) {
	const items = query.data?.pages.flatMap((page) => page.items) ?? [];
	const cardGrid = "grid gap-3 sm:grid-cols-2 xl:grid-cols-3";
	if (query.isPending)
		return (
			<div className={cards ? cardGrid : "grid gap-2"}>
				<output className="sr-only">Carregando lista</output>
				{[0, 1].map((row) => (
					<div
						key={row}
						aria-hidden="true"
						className={`${cards ? "h-24" : "h-13"} rounded-xl bg-accent motion-safe:animate-pulse`}
					/>
				))}
			</div>
		);
	return (
		<div className="grid gap-3">
			{items.length > 0 ? (
				<ul
					className={
						cards
							? cardGrid
							: "divide-y divide-border rounded-xl border border-border bg-background"
					}
				>
					{items.map((item) => (
						<li
							className={
								cards
									? "grid min-w-0 gap-3 rounded-xl border border-border bg-background p-4"
									: "flex flex-wrap items-center justify-between gap-x-3 gap-y-2 px-3 py-2.5 sm:px-4"
							}
							key={item.uid}
						>
							{render(item)}
						</li>
					))}
				</ul>
			) : (
				!query.error && (
					<p className="rounded-xl border border-dashed border-border px-4 py-5 text-sm text-muted-foreground">
						{empty}
					</p>
				)
			)}
			{query.error && (
				<div className="flex flex-wrap items-center gap-2">
					<p role="alert" className="text-sm text-destructive">
						{authErrorMessage(query.error)}
					</p>
					<Button
						type="button"
						variant="ghost"
						className="h-9 px-3"
						onClick={() => {
							void query.refetch();
						}}
					>
						Tentar novamente
					</Button>
				</div>
			)}
			{query.hasNextPage && (
				<Button
					type="button"
					variant="outline"
					className="h-9 justify-self-start px-3"
					disabled={query.isFetchingNextPage}
					onClick={() => {
						void query.fetchNextPage();
					}}
				>
					{query.isFetchingNextPage ? "Carregando…" : "Carregar mais"}
				</Button>
			)}
		</div>
	);
}

export function MesaPerson({
	name,
	detail,
}: {
	name: string;
	detail?: string;
}) {
	return (
		<div className="flex min-w-0 flex-1 basis-28 items-center gap-2.5">
			<span className="grid size-8 shrink-0 place-items-center rounded-full bg-accent text-muted-foreground">
				<UserRound aria-hidden="true" className="size-4" />
			</span>
			<div className="min-w-0">
				<p className="wrap-break-word text-sm font-medium">{name}</p>
				{detail && (
					<p className="wrap-break-word text-xs text-muted-foreground">
						{detail}
					</p>
				)}
			</div>
		</div>
	);
}

export function MesaPlayerIdentity({ player }: { player: MesaPlayer }) {
	const username = player.username ? `@${player.username}` : undefined;
	return (
		<MesaPerson
			name={player.displayName || username || "Jogador sem perfil"}
			detail={player.displayName ? username : undefined}
		/>
	);
}
