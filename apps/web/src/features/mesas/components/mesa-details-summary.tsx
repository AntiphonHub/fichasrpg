import { useCoverImage } from "../hooks/use-cover-image";
import type { MesaApiUser, MesaDetails } from "../mesas-api";

const sessionDate = new Intl.DateTimeFormat("pt-BR", {
	dateStyle: "long",
	timeZone: "UTC",
});

export function MesaDetailsSummary({
	mesa,
	user,
}: {
	mesa: MesaDetails;
	user: MesaApiUser;
}) {
	const cover = useCoverImage(user, mesa.coverImageUrl);
	const isPrivate = mesa.visibility === "private";
	const hasContentNotes = mesa.adultsOnly || mesa.usesAi || mesa.contentWarning;
	return (
		<>
			<header
				className={
					mesa.coverImageUrl
						? "relative isolate grid min-h-52 content-end overflow-hidden rounded-2xl bg-[#211f1d] px-4 pt-16 pb-5 text-white sm:min-h-76 sm:px-7 sm:pb-7"
						: "grid"
				}
			>
				{cover && (
					<>
						<img
							src={cover}
							alt=""
							className="absolute inset-0 -z-20 size-full object-cover"
						/>
						<div
							aria-hidden="true"
							className="absolute inset-0 -z-10 bg-linear-to-t from-black via-black/55 to-transparent"
						/>
					</>
				)}
				<div className="grid min-w-0 gap-2">
					<h1
						id="mesa-title"
						className="wrap-break-word text-2xl font-semibold tracking-tight sm:text-4xl"
					>
						{mesa.name}
					</h1>
					{mesa.description && (
						<p className="max-w-2xl whitespace-pre-wrap wrap-break-word text-sm leading-relaxed">
							{mesa.description}
						</p>
					)}
					<p
						className={
							mesa.coverImageUrl
								? "wrap-break-word text-sm text-white/85"
								: "wrap-break-word text-sm text-muted-foreground"
						}
					>
						{mesa.system.name}
					</p>
				</div>
			</header>
			{(mesa.schedule || !isPrivate || hasContentNotes) && (
				<div className="grid gap-6 border-t border-border pt-5 sm:grid-cols-2">
					{(mesa.schedule || !isPrivate) && (
						<section className="grid content-start gap-2">
							<h3 className="font-semibold">Agenda e inscrições</h3>
							{mesa.schedule && (
								<p className="wrap-break-word text-sm text-muted-foreground">
									{sessionDate.format(
										new Date(`${mesa.schedule.startDate}T00:00:00Z`),
									)}{" "}
									às {mesa.schedule.time} ({mesa.schedule.timeZone}) ·{" "}
									{mesa.schedule.recurrence === "weekly"
										? "Semanal"
										: "Sessão única"}
								</p>
							)}
							{!isPrivate && (
								<p className="text-sm text-muted-foreground">
									{mesa.recruitmentOpen
										? "Inscrições abertas"
										: "Inscrições fechadas"}
								</p>
							)}
						</section>
					)}
					{hasContentNotes && (
						<section className="grid content-start gap-2">
							<h3 className="font-semibold">Avisos de conteúdo</h3>
							{mesa.adultsOnly && (
								<p className="text-sm text-muted-foreground">Somente 18+</p>
							)}
							{mesa.usesAi && (
								<p className="text-sm text-muted-foreground">
									Usa conteúdo gerado por IA
								</p>
							)}
							{mesa.contentWarning && (
								<p className="whitespace-pre-wrap wrap-break-word text-sm text-muted-foreground">
									{mesa.contentWarning}
								</p>
							)}
						</section>
					)}
				</div>
			)}
		</>
	);
}
