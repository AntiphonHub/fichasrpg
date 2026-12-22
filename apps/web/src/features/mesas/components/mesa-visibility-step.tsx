import { Check, Globe2, LockKeyhole } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { useId } from "react";
import { useFormContext, useWatch } from "react-hook-form";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import {
	FormField,
	fieldDescription,
} from "@/features/auth/components/form-field";
import type { CreateMesaInput } from "../schemas/mesas.schema";

const options = [
	{
		value: "private",
		title: "Privada",
		description: "Só quem receber um convite ou link poderá pedir para entrar.",
		icon: LockKeyhole,
	},
	{
		value: "public",
		title: "Pública",
		description:
			"A mesa pode aparecer no Início para receber pedidos de entrada.",
		icon: Globe2,
	},
] as const;

const brazilZones = [
	["America/Sao_Paulo", "Brasília, São Paulo e Rio de Janeiro"],
	["America/Fortaleza", "Fortaleza"],
	["America/Recife", "Recife"],
	["America/Belem", "Belém"],
	["America/Manaus", "Manaus"],
	["America/Cuiaba", "Cuiabá"],
	["America/Rio_Branco", "Rio Branco"],
	["America/Noronha", "Fernando de Noronha"],
] as const;

export const localTimeZone =
	Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";

function zoneLabel(zone: string) {
	return (
		brazilZones.find(([value]) => value === zone)?.[1] ??
		(zone === "UTC"
			? "UTC"
			: zone.split("/").at(-1)?.replaceAll("_", " ") || zone)
	);
}

const otherZones = [
	...new Set([
		"UTC",
		"Europe/Lisbon",
		...(Intl.supportedValuesOf?.("timeZone") ?? []),
	]),
]
	.filter(
		(zone) =>
			zone !== localTimeZone && !brazilZones.some(([value]) => value === zone),
	)
	.map((zone) => ({
		value: zone,
		label: zone === "Europe/Lisbon" ? "Lisboa" : zoneLabel(zone),
	}))
	.sort((a, b) => a.label.localeCompare(b.label, "pt-BR"));

export function MesaVisibilityStep() {
	const id = useId();
	const form = useFormContext<CreateMesaInput>();
	const visibility = useWatch({ control: form.control, name: "visibility" });
	const reducedMotion = useReducedMotion();
	const { errors } = form.formState;
	return (
		<div className="grid gap-6">
			<fieldset className="grid min-w-0 gap-3 sm:grid-cols-2">
				<legend className="sr-only">Visibilidade da mesa</legend>
				{options.map(({ value, title, description, icon: Icon }) => (
					<label
						key={value}
						className="group flex cursor-pointer items-start gap-3 rounded-2xl border border-border bg-background p-4 transition-colors hover:border-input focus-within:ring-2 focus-within:ring-ring has-checked:border-[#9c713c] has-checked:bg-[light-dark(#f8f0e4,#3c2e24)]"
					>
						<input
							type="radio"
							value={value}
							className="sr-only"
							{...form.register("visibility")}
						/>
						<Icon className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
						<span className="grid flex-1 gap-1">
							<span className="font-semibold">{title}</span>
							<span className="text-sm leading-relaxed text-muted-foreground">
								{description}
							</span>
						</span>
						<span
							className="grid size-5 shrink-0 place-items-center rounded-full border border-input group-has-checked:border-[#9c713c] group-has-checked:bg-[#9c713c] group-has-checked:text-white"
							aria-hidden="true"
						>
							<Check className="size-3.5 opacity-0 group-has-checked:opacity-100" />
						</span>
					</label>
				))}
			</fieldset>
			{visibility === "public" && (
				<motion.div
					initial={reducedMotion ? false : { opacity: 0, y: 8 }}
					animate={{ opacity: 1, y: 0 }}
					className="grid gap-4 border-t border-border pt-5"
				>
					<h4 className="font-semibold">Quando começa a campanha?</h4>
					<div className="grid grid-cols-2 gap-3">
						<FormField
							id={`${id}-date`}
							label="Data de início"
							error={errors.startDate?.message}
						>
							<Input
								id={`${id}-date`}
								type="date"
								aria-invalid={!!errors.startDate}
								aria-describedby={fieldDescription(
									`${id}-date`,
									errors.startDate?.message,
								)}
								{...form.register("startDate")}
							/>
						</FormField>
						<FormField
							id={`${id}-time`}
							label="Horário"
							error={errors.time?.message}
						>
							<Input
								id={`${id}-time`}
								type="time"
								aria-invalid={!!errors.time}
								aria-describedby={fieldDescription(
									`${id}-time`,
									errors.time?.message,
								)}
								{...form.register("time")}
							/>
						</FormField>
					</div>
					<div className="grid gap-3 sm:grid-cols-2">
						<FormField
							id={`${id}-zone`}
							label="Fuso horário"
							error={errors.timeZone?.message}
						>
							<NativeSelect
								id={`${id}-zone`}
								aria-invalid={!!errors.timeZone}
								aria-describedby={fieldDescription(
									`${id}-zone`,
									errors.timeZone?.message,
								)}
								{...form.register("timeZone")}
							>
								<option value={localTimeZone}>
									Seu horário local · {zoneLabel(localTimeZone)}
								</option>
								<optgroup label="Brasil">
									{brazilZones
										.filter(([zone]) => zone !== localTimeZone)
										.map(([zone, label]) => (
											<option key={zone} value={zone}>
												{label}
											</option>
										))}
								</optgroup>
								<optgroup label="Outras cidades e fusos">
									{otherZones.map(({ value, label }) => (
										<option key={value} value={value}>
											{label}
										</option>
									))}
								</optgroup>
							</NativeSelect>
						</FormField>
						<FormField id={`${id}-recurrence`} label="Frequência">
							<NativeSelect
								id={`${id}-recurrence`}
								{...form.register("recurrence")}
							>
								<option value="weekly">Toda semana</option>
								<option value="once">Sessão única</option>
							</NativeSelect>
						</FormField>
					</div>
					<label className="flex w-fit items-center gap-2 text-sm">
						<input
							type="checkbox"
							className="size-4 accent-primary"
							{...form.register("recruitmentOpen")}
						/>{" "}
						Abrir inscrições ao criar
					</label>
				</motion.div>
			)}
		</div>
	);
}
