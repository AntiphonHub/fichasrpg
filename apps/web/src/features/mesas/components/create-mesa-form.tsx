import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { useCallback, useId, useState } from "react";
import {
	type FieldPath,
	FormProvider,
	useForm,
	useFormContext,
} from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { authErrorMessage } from "@/features/auth/auth-api";
import {
	FormField,
	fieldDescription,
} from "@/features/auth/components/form-field";
import {
	type CreateMesaInput,
	createMesaFormSchema,
} from "../schemas/mesas.schema";
import { MesaContentStep } from "./mesa-content-step";
import { type MesaSystemChoices, MesaSystemStep } from "./mesa-system-step";
import { localTimeZone, MesaVisibilityStep } from "./mesa-visibility-step";

const steps = [
	{
		key: "basics",
		label: "Informações",
		title: "Como sua mesa se chama?",
		fields: ["name", "description"],
	},
	{
		key: "system",
		label: "Sistema",
		title: "Qual sistema vocês vão jogar?",
		fields: ["preset", "systemName"],
	},
	{
		key: "visibility",
		label: "Visibilidade",
		title: "Quem pode encontrar sua mesa?",
		fields: [
			"visibility",
			"startDate",
			"time",
			"timeZone",
			"recurrence",
			"recruitmentOpen",
		],
	},
	{
		key: "content",
		label: "Conteúdo",
		title: "O que o grupo precisa saber?",
		fields: [],
	},
] satisfies {
	key: string;
	label: string;
	title: string;
	fields: FieldPath<CreateMesaInput>[];
}[];

export function CreateMesaForm({
	busy,
	error,
	onSubmit,
	onClose,
	...systems
}: MesaSystemChoices & {
	busy: boolean;
	error: unknown;
	onSubmit: (input: CreateMesaInput) => void;
	onClose: () => void;
}) {
	const id = useId();
	const [stepIndex, setStepIndex] = useState(0);
	const form = useForm<CreateMesaInput>({
		resolver: zodResolver(createMesaFormSchema),
		mode: "onChange",
		defaultValues: {
			name: "",
			description: "",
			preset: "",
			systemName: "",
			visibility: "private",
			adultsOnly: false,
			usesAi: false,
			contentWarning: "",
			recruitmentOpen: true,
			startDate: "",
			time: "",
			timeZone: localTimeZone,
			recurrence: "weekly",
			coverImage: null,
		},
	});
	const reducedMotion = useReducedMotion();
	const step = steps[stepIndex];
	const lastStep = stepIndex === steps.length - 1;
	const focusStep = useCallback((heading: HTMLHeadingElement | null) => {
		heading?.focus();
	}, []);

	return (
		<FormProvider {...form}>
			<motion.section
				aria-labelledby={`${id}-title`}
				initial={reducedMotion ? false : { opacity: 0, y: 10 }}
				animate={{ opacity: 1, y: 0 }}
				transition={{ duration: 0.22 }}
				className="mx-auto grid w-full max-w-3xl gap-5 px-5 pb-8 sm:gap-6 lg:px-8 lg:pt-9"
			>
				<header className="grid justify-items-start gap-3">
					<Button
						type="button"
						variant="ghost"
						className="-ml-2 h-9 px-2 text-muted-foreground"
						onClick={onClose}
						disabled={busy}
					>
						<ArrowLeft aria-hidden="true" /> Voltar para mesas
					</Button>
					<h2
						id={`${id}-title`}
						className="text-2xl font-semibold tracking-tight sm:text-3xl"
					>
						Criar mesa
					</h2>
				</header>
				<div className="h-1.5 overflow-hidden rounded-full bg-accent">
					<progress
						aria-label={`Etapa ${stepIndex + 1} de ${steps.length} · ${step.label}`}
						value={stepIndex + 1}
						max={steps.length}
						className="sr-only"
					/>
					<motion.div
						aria-hidden="true"
						initial={false}
						animate={{ scaleX: (stepIndex + 1) / steps.length }}
						transition={{ duration: reducedMotion ? 0 : 0.25 }}
						className="h-full origin-left rounded-full bg-[light-dark(#926233,#c99a62)]"
					/>
				</div>
				<form
					noValidate
					onSubmit={async (event) => {
						event.preventDefault();
						if (busy) return;
						if (lastStep) {
							await form.handleSubmit(onSubmit)();
						} else if (await form.trigger(step.fields, { shouldFocus: true })) {
							setStepIndex(stepIndex + 1);
						}
					}}
					className="grid min-w-0"
				>
					<motion.div
						key={step.key}
						initial={reducedMotion ? false : { opacity: 0, y: 8 }}
						animate={{ opacity: 1, y: 0 }}
						transition={{ duration: 0.16 }}
						className="grid min-w-0 gap-5 sm:gap-6"
					>
						<h3
							ref={focusStep}
							tabIndex={-1}
							className="scroll-mt-40 text-xl font-semibold tracking-tight outline-none sm:text-2xl"
						>
							{step.title}
						</h3>
						<fieldset disabled={busy} className="min-w-0">
							<legend className="sr-only">{step.label}</legend>
							{step.key === "basics" && <MesaBasicsStep />}
							{step.key === "system" && <MesaSystemStep {...systems} />}
							{step.key === "visibility" && <MesaVisibilityStep />}
							{step.key === "content" && <MesaContentStep disabled={busy} />}
						</fieldset>
						{lastStep && error != null && (
							<p role="alert" className="text-sm text-destructive">
								{authErrorMessage(error)}
							</p>
						)}
						<footer className="flex flex-wrap justify-between gap-2 border-t border-border pt-4">
							{stepIndex > 0 ? (
								<Button
									type="button"
									variant="ghost"
									disabled={busy}
									onClick={() => setStepIndex(stepIndex - 1)}
								>
									<ArrowLeft aria-hidden="true" /> Voltar
								</Button>
							) : (
								<Button
									type="button"
									variant="ghost"
									disabled={busy}
									onClick={onClose}
								>
									Cancelar
								</Button>
							)}
							<Button type="submit" disabled={busy}>
								{lastStep ? (busy ? "Criando…" : "Criar mesa") : "Continuar"}
								{!lastStep && <ArrowRight aria-hidden="true" />}
							</Button>
						</footer>
					</motion.div>
				</form>
			</motion.section>
		</FormProvider>
	);
}

function MesaBasicsStep() {
	const id = useId();
	const {
		register,
		formState: { errors },
	} = useFormContext<CreateMesaInput>();
	return (
		<div className="grid gap-5">
			<FormField
				id={`${id}-name`}
				label="Nome da mesa"
				error={errors.name?.message}
			>
				<Input
					id={`${id}-name`}
					placeholder="Ex. As ruínas de Valemor"
					maxLength={120}
					aria-required="true"
					aria-invalid={!!errors.name}
					aria-describedby={fieldDescription(
						`${id}-name`,
						errors.name?.message,
					)}
					{...register("name")}
				/>
			</FormField>
			<FormField
				id={`${id}-description`}
				label="Sinopse (opcional)"
				error={errors.description?.message}
			>
				<textarea
					id={`${id}-description`}
					rows={4}
					maxLength={4000}
					placeholder="Apresente o mundo e o que reúne o grupo."
					className="w-full resize-y rounded-xl border border-input bg-field px-3 py-2.5 text-base outline-none focus-visible:ring-2 focus-visible:ring-ring sm:text-sm"
					aria-invalid={!!errors.description}
					aria-describedby={fieldDescription(
						`${id}-description`,
						errors.description?.message,
					)}
					{...register("description")}
				/>
			</FormField>
		</div>
	);
}
