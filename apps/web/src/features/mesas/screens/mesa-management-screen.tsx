import type { UseQueryResult } from "@tanstack/react-query";
import { Check, X } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { Button } from "@/components/ui/button";
import { AuthApiError, authErrorMessage } from "@/features/auth/auth-api";
import { MesaDetailsSummary } from "../components/mesa-details-summary";
import {
	MesaDirectInvite,
	MesaShareLink,
} from "../components/mesa-master-invites";
import { BackToMesas, mesaPageClass } from "../components/mesa-page";
import {
	MesaPerson,
	MesaPlayerIdentity,
	MesaRoster,
	type MesaRosterQuery,
} from "../components/mesa-roster";
import type {
	MesaApiUser,
	MesaDetails,
	MesaInvite,
	MesaInviteLink,
	MesaJoinRequest,
	MesaPlayer,
} from "../mesas-api";

const rowButton = "h-8 gap-1.5 px-2.5 text-xs";

export function MesaMasterState({
	loading,
	error,
	onRetry,
}: {
	loading: boolean;
	error: unknown;
	onRetry: () => void;
}) {
	const retryable =
		error != null &&
		!(error instanceof AuthApiError && error.code === "MESA_NOT_FOUND");
	return (
		<section className={mesaPageClass}>
			<BackToMesas />
			{loading ? (
				<div>
					<output className="sr-only">Carregando mesa</output>
					<div
						aria-hidden="true"
						className="grid gap-4 motion-safe:animate-pulse"
					>
						<div className="h-32 rounded-2xl bg-accent sm:h-44" />
						<div className="h-7 w-1/2 rounded bg-accent" />
						<div className="h-16 rounded-xl bg-accent" />
					</div>
				</div>
			) : (
				<div role="alert" className="grid justify-items-start gap-3">
					<h2 className="text-xl font-semibold">
						Não foi possível abrir a mesa
					</h2>
					<p className="text-sm text-muted-foreground">
						{retryable
							? authErrorMessage(error)
							: "Esta mesa não está disponível para você."}
					</p>
					{retryable && (
						<Button variant="outline" onClick={onRetry}>
							Tentar novamente
						</Button>
					)}
				</div>
			)}
		</section>
	);
}

type MesaManagementProps = {
	user: MesaApiUser;
	mesa: MesaDetails;
	notice: string;
	players: MesaRosterQuery<MesaPlayer>;
	requests: MesaRosterQuery<MesaJoinRequest>;
	invites: MesaRosterQuery<MesaInvite>;
	link: Pick<
		UseQueryResult<MesaInviteLink>,
		"data" | "isPending" | "error" | "refetch"
	>;
	decisionBusy: boolean;
	decisionError: unknown;
	onDecide: (uid: string, decision: "approve" | "reject") => void;
	inviteBusy: boolean;
	inviteError: unknown;
	onInvite: (username: string) => Promise<void>;
	onCancelInvite: (uid: string) => void;
	linkBusy: boolean;
	linkError: unknown;
	onChangeLink: (enabled: boolean) => void;
};

export function MesaManagementScreen({
	user,
	mesa,
	notice,
	players,
	requests,
	invites,
	link,
	decisionBusy,
	decisionError,
	onDecide,
	inviteBusy,
	inviteError,
	onInvite,
	onCancelInvite,
	linkBusy,
	linkError,
	onChangeLink,
}: MesaManagementProps) {
	const reducedMotion = useReducedMotion();
	const privateMesa = mesa.visibility === "private";
	const canManage = mesa.masterUid === user.uid;
	return (
		<motion.section
			aria-labelledby="mesa-title"
			initial={reducedMotion ? false : { opacity: 0, y: 8 }}
			animate={{ opacity: 1, y: 0 }}
			transition={{ duration: 0.2 }}
			className={mesaPageClass}
		>
			<BackToMesas />
			<MesaDetailsSummary user={user} mesa={mesa} />
			<output
				className={
					notice ? "rounded-lg bg-accent px-3 py-2 text-sm" : "sr-only"
				}
			>
				{notice}
			</output>
			<div
				className={`grid items-start gap-6 border-t border-border pt-5 xl:gap-8 ${canManage ? "xl:grid-cols-[minmax(0,1fr)_minmax(0,22rem)]" : ""}`}
			>
				<div className="grid min-w-0 gap-6 lg:gap-8">
					{!canManage && (
						<section aria-labelledby="mesa-master" className="grid gap-3">
							<h3 id="mesa-master" className="text-lg font-semibold">
								Mestre
							</h3>
							<div className="rounded-xl border border-border bg-background p-4">
								{mesa.master ? (
									<MesaPlayerIdentity player={mesa.master} />
								) : (
									<p className="text-sm text-muted-foreground">
										Perfil indisponível.
									</p>
								)}
							</div>
						</section>
					)}
					<section aria-labelledby="mesa-players" className="grid gap-3">
						<h3 id="mesa-players" className="text-lg font-semibold">
							Jogadores
						</h3>
						<MesaRoster
							query={players}
							empty="Nenhum jogador entrou na mesa ainda."
							render={(player) => <MesaPlayerIdentity player={player} />}
						/>
					</section>
					{canManage && (
						<section aria-labelledby="mesa-requests" className="grid gap-3">
							<h3 id="mesa-requests" className="text-lg font-semibold">
								Pedidos de entrada
							</h3>
							{decisionError != null && (
								<p role="alert" className="text-sm text-destructive">
									{authErrorMessage(decisionError)}
								</p>
							)}
							<MesaRoster
								query={requests}
								empty="Nenhum pedido pendente."
								render={(entry) => {
									const name = entry.username
										? `@${entry.username}`
										: "Jogador sem @";
									return (
										<>
											<MesaPerson
												name={name}
												detail={
													entry.source === "link"
														? "Via link de convite"
														: "Via mesa pública"
												}
											/>
											{canManage && (
												<div className="flex flex-wrap gap-1.5">
													<Button
														type="button"
														variant="ghost"
														className={`${rowButton} text-[light-dark(#854d58,#cb929b)] hover:bg-[light-dark(#f3e8e8,#38282c)]`}
														aria-label={`Recusar pedido de ${name}`}
														disabled={decisionBusy}
														onClick={() => onDecide(entry.uid, "reject")}
													>
														<X aria-hidden="true" /> Recusar
													</Button>
													<Button
														type="button"
														variant="outline"
														className={`${rowButton} border-[light-dark(#9ab0a0,#4a6050)] bg-[light-dark(#eef2ed,#252f28)] text-[light-dark(#426650,#a2bea8)] hover:bg-[light-dark(#e1ebe1,#304034)]`}
														aria-label={`Aprovar pedido de ${name}`}
														disabled={decisionBusy}
														onClick={() => onDecide(entry.uid, "approve")}
													>
														<Check aria-hidden="true" /> Aprovar
													</Button>
												</div>
											)}
										</>
									);
								}}
							/>
						</section>
					)}
				</div>
				{canManage && (
					<section
						aria-labelledby="mesa-invites"
						className="grid min-w-0 gap-4 border-t border-border pt-5 xl:border-t-0 xl:border-l xl:pt-0 xl:pl-6"
					>
						<h3 id="mesa-invites" className="text-lg font-semibold">
							Convites
						</h3>
						{canManage && (
							<MesaDirectInvite
								busy={inviteBusy}
								error={inviteError}
								onInvite={onInvite}
							/>
						)}
						<div className="grid gap-2">
							<h4 className="text-sm font-semibold">Convites pendentes</h4>
							<MesaRoster
								query={invites}
								empty="Nenhum convite pendente."
								render={(entry) => (
									<>
										<MesaPerson name={`@${entry.username}`} />
										{canManage && (
											<Button
												type="button"
												variant="ghost"
												className={rowButton}
												aria-label={`Cancelar convite de @${entry.username}`}
												disabled={inviteBusy}
												onClick={() => onCancelInvite(entry.uid)}
											>
												Cancelar
											</Button>
										)}
									</>
								)}
							/>
						</div>
						{canManage && privateMesa && (
							<div className="border-t border-border pt-4">
								{link.isPending ? (
									<output className="text-sm text-muted-foreground">
										Carregando link de convite…
									</output>
								) : link.error && !link.data ? (
									<div className="grid justify-items-start gap-2">
										<p role="alert" className="text-sm text-destructive">
											{authErrorMessage(link.error)}
										</p>
										<Button
											type="button"
											variant="outline"
											className="h-9"
											onClick={() => {
												void link.refetch();
											}}
										>
											Recarregar link
										</Button>
									</div>
								) : (
									<MesaShareLink
										url={link.data?.url ?? null}
										busy={linkBusy}
										error={linkError}
										onChange={onChangeLink}
									/>
								)}
							</div>
						)}
					</section>
				)}
			</div>
		</motion.section>
	);
}
