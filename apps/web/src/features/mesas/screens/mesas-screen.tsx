import {
	Tabs,
	TabsContent,
	TabsContents,
	TabsHighlight,
	TabsHighlightItem,
	TabsList,
	TabsTrigger,
} from "@animate-ui/react/primitives/tabs";
import { Crown, KeyRound, Plus, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { type MesaListState, MesasList } from "../components/mesas-list";
import type { MesaApiUser, MesaRole } from "../mesas-api";
import { mesaRoleSchema } from "../schemas/mesas.schema";

const tabs = [
	{ role: "master", label: "Mestre", icon: Crown },
	{ role: "player", label: "Jogador", icon: UserRound },
] as const;

export function MesasScreen({
	user,
	role,
	lists,
	notice,
	onRoleChange,
	onCreate,
	onInvite,
}: {
	user: MesaApiUser;
	role: MesaRole;
	lists: Record<MesaRole, MesaListState>;
	notice: string;
	onRoleChange: (role: MesaRole) => void;
	onCreate: () => void;
	onInvite: () => void;
}) {
	return (
		<section
			aria-labelledby="minhas-mesas"
			className="mx-auto grid w-full max-w-6xl gap-6 px-5 pb-8 lg:gap-8 lg:px-8 lg:pt-9"
		>
			<header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4 border-b border-border pb-5 lg:pb-6">
				<h2
					id="minhas-mesas"
					className="text-xl leading-tight font-semibold tracking-tight sm:text-2xl lg:text-3xl"
				>
					Minhas mesas
				</h2>
				<div className="flex w-full flex-wrap gap-2 sm:w-auto">
					<Button
						type="button"
						variant="outline"
						className="grow sm:grow-0"
						onClick={onInvite}
					>
						<KeyRound aria-hidden="true" /> Inserir código
					</Button>
					<Button type="button" className="grow sm:grow-0" onClick={onCreate}>
						<Plus aria-hidden="true" /> Criar mesa
					</Button>
				</div>
			</header>
			{notice && (
				<output className="rounded-xl border border-border bg-background px-4 py-3 text-sm">
					{notice}
				</output>
			)}
			<Tabs
				value={role}
				onValueChange={(value) => onRoleChange(mesaRoleSchema.parse(value))}
				className="grid min-w-0 gap-5"
			>
				<TabsList
					aria-label="Seu papel nas mesas"
					className="relative grid w-fit grid-cols-2 rounded-full border border-border bg-field p-1"
				>
					<TabsHighlight className="absolute inset-0 rounded-full border border-border bg-app-surface shadow-sm">
						{tabs.map(({ role, label, icon: Icon }) => (
							<TabsHighlightItem key={role} value={role} className="relative">
								<TabsTrigger
									value={role}
									className="relative inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-full px-5 text-sm font-medium whitespace-nowrap text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring data-[state=active]:text-foreground"
								>
									<Icon className="size-4" aria-hidden="true" /> {label}
								</TabsTrigger>
							</TabsHighlightItem>
						))}
					</TabsHighlight>
				</TabsList>
				<TabsContents className="min-w-0">
					{tabs.map(({ role: tabRole }) => (
						<TabsContent
							key={tabRole}
							value={tabRole}
							aria-hidden={tabRole !== role}
							className="outline-none"
						>
							<MesasList
								list={lists[tabRole]}
								role={tabRole}
								user={user}
								onEmptyAction={tabRole === "master" ? onCreate : onInvite}
							/>
						</TabsContent>
					))}
				</TabsContents>
			</Tabs>
		</section>
	);
}
