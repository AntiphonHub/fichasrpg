import { Link } from "@tanstack/react-router";
import { Dices, ShieldAlert } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { Button } from "@/components/ui/button";
import { BackToMesas, mesaPageClass } from "../components/mesa-page";
import {
	MesaPlayerIdentity,
	MesaRoster,
	type MesaRosterQuery,
} from "../components/mesa-roster";
import type { MesaDetails, MesaPlayer } from "../mesas-api";
import type { MesaSheet } from "../schemas/mesa-sheet.schema";

export function MesaSessionScreen({
	mesa,
	players,
	isPlayer,
	sheet,
	sheetLoading,
}: {
	mesa: MesaDetails;
	players: MesaRosterQuery<MesaPlayer>;
	isPlayer: boolean;
	sheet?: MesaSheet;
	sheetLoading: boolean;
}) {
	const reducedMotion = useReducedMotion();
	const resources = sheet?.revision
		? mesa.system.sections
				.filter((section) => !section.repeatable)
				.flatMap(({ fields }) => fields)
				.filter(
					(field) =>
						field.type === "number" &&
						field.quickAdjust &&
						typeof sheet.values[field.id] === "number",
				)
		: [];
	return (
		<motion.section
			aria-labelledby="mesa-session-title"
			initial={reducedMotion ? false : { opacity: 0, y: 8 }}
			animate={{ opacity: 1, y: 0 }}
			transition={{ duration: 0.2 }}
			className={mesaPageClass}
		>
			<header className="grid gap-4">
				<BackToMesas />
				<h2
					id="mesa-session-title"
					className="wrap-break-word text-2xl font-semibold tracking-tight sm:text-4xl"
				>
					{mesa.name}
				</h2>
			</header>
			{isPlayer && (
				<section
					aria-labelledby="session-character"
					className="grid gap-3 rounded-xl border border-border bg-background p-4"
				>
					<div className="flex flex-wrap items-center justify-between gap-3">
						<h3
							id="session-character"
							className="wrap-break-word text-lg font-semibold"
						>
							{sheet?.name || "Seu personagem"}
						</h3>
						<Button variant="outline" asChild>
							<Link to="/mesas/$mesaId/ficha" params={{ mesaId: mesa.id }}>
								{sheet?.revision === 0 ? "Criar ficha" : "Abrir ficha"}
							</Link>
						</Button>
					</div>
					{sheetLoading && (
						<output className="text-sm text-muted-foreground">
							Carregando personagem…
						</output>
					)}
					{resources.length > 0 && (
						<dl className="flex flex-wrap gap-x-6 gap-y-2">
							{resources.map((field) => {
								if (field.type !== "number") return null;
								const maximumId = field.quickAdjust?.maximumFieldId;
								const maximum = maximumId
									? sheet?.values[maximumId]
									: field.quickAdjust?.maximum;
								return (
									<div className="grid gap-0.5" key={field.id}>
										<dt className="text-xs text-muted-foreground">
											{field.name}
										</dt>
										<dd className="font-medium tabular-nums">
											{sheet?.values[field.id]}
											{typeof maximum === "number" ? ` / ${maximum}` : ""}
										</dd>
									</div>
								);
							})}
						</dl>
					)}
				</section>
			)}
			<section
				aria-labelledby="session-players"
				className="grid gap-3 border-t border-border pt-5"
			>
				<h3 id="session-players" className="text-lg font-semibold">
					{isPlayer ? "Grupo" : "Jogadores"}
				</h3>
				<MesaRoster
					cards
					query={players}
					empty="Nenhum jogador entrou na mesa ainda."
					render={(player) => <MesaPlayerIdentity player={player} />}
				/>
			</section>
			<div className="grid gap-4 sm:grid-cols-2">
				<section
					aria-labelledby="session-creatures"
					className="grid gap-2 rounded-xl border border-border bg-background p-4"
				>
					<h3
						id="session-creatures"
						className="flex items-center gap-2 font-semibold"
					>
						<ShieldAlert
							aria-hidden="true"
							className="size-4 text-muted-foreground"
						/>{" "}
						Criaturas e desafios
					</h3>
					<p className="text-sm text-muted-foreground">
						Os encontros da sessão aparecerão aqui.
					</p>
				</section>
				<section
					aria-labelledby="session-rolls"
					className="grid gap-2 rounded-xl border border-border bg-background p-4"
				>
					<h3
						id="session-rolls"
						className="flex items-center gap-2 font-semibold"
					>
						<Dices
							aria-hidden="true"
							className="size-4 text-muted-foreground"
						/>{" "}
						Rolagens
					</h3>
					<p className="text-sm text-muted-foreground">
						O histórico de rolagens da sessão aparecerá aqui.
					</p>
				</section>
			</div>
		</motion.section>
	);
}
