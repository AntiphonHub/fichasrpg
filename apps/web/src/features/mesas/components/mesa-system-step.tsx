import { Check, Dice5, Plus, Search } from "lucide-react";
import { motion, useReducedMotion, useSpring } from "motion/react";
import { type ComponentPropsWithRef, useId, useState } from "react";
import { useController, useFormContext } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
	FormField,
	fieldDescription,
} from "@/features/auth/components/form-field";
import { useCoverImage } from "../hooks/use-cover-image";
import type { MesaApiUser, Preset } from "../mesas-api";
import type { CreateMesaInput } from "../schemas/mesas.schema";

export type MesaSystemChoices = {
	user: MesaApiUser;
	presets: Preset[];
	loadingPresets: boolean;
	presetError: boolean;
	onRetryPresets: () => void;
};

const custom: Pick<Preset, "id" | "name" | "coverImageUrl"> = {
	id: "custom",
	name: "Sistema em branco",
	coverImageUrl: null,
};

function searchableName(value: string) {
	return value
		.normalize("NFD")
		.replace(/\p{Diacritic}/gu, "")
		.toLowerCase()
		.trim();
}

export function MesaSystemStep({
	user,
	presets,
	loadingPresets,
	presetError,
	onRetryPresets,
}: MesaSystemChoices) {
	const id = useId();
	const form = useFormContext<CreateMesaInput>();
	const { field } = useController<CreateMesaInput, "preset">({
		name: "preset",
	});
	const [search, setSearch] = useState("");
	const { errors } = form.formState;
	const error = errors.preset?.message;
	const searchTerm = searchableName(search);
	const matchingPresets = presets.filter(({ name }) =>
		searchableName(name).includes(searchTerm),
	);
	const choices = [...matchingPresets, custom];
	const hiddenSelection = choices.some(({ id }) => id === field.value)
		? undefined
		: presets.find(({ id }) => id === field.value);
	const focusChoice =
		hiddenSelection || !field.value ? choices[0]?.id : field.value;

	return (
		<div className="grid gap-4">
			<div className="relative w-full sm:max-w-xs">
				<Search
					aria-hidden="true"
					className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
				/>
				<Input
					type="search"
					aria-label="Buscar sistema"
					placeholder="Buscar sistema"
					className="pl-9"
					value={search}
					onChange={(event) => setSearch(event.target.value)}
					onKeyDown={(event) => {
						if (event.key === "Enter" && !event.nativeEvent.isComposing)
							event.preventDefault();
					}}
				/>
			</div>
			{searchTerm &&
				!loadingPresets &&
				!presetError &&
				matchingPresets.length === 0 && (
					<output className="text-sm text-muted-foreground">
						Nenhum sistema encontrado.
					</output>
				)}
			{hiddenSelection && (
				<p className="text-sm text-muted-foreground">
					Sistema escolhido · {hiddenSelection.name}
				</p>
			)}
			<fieldset
				aria-describedby={error ? `${id}-error` : undefined}
				className="min-w-0"
			>
				<legend className="sr-only">Sistema de fichas</legend>
				<div className="-mx-2 grid max-h-[clamp(13rem,50svh,27rem)] grid-cols-2 content-start gap-3 overflow-auto px-2 py-2 sm:grid-cols-3 lg:grid-cols-4">
					{loadingPresets && (
						<div
							className="aspect-4/3 rounded-xl bg-accent motion-safe:animate-pulse"
							aria-hidden="true"
						/>
					)}
					{choices.map((preset) => (
						<SystemChoice
							key={preset.id}
							user={user}
							preset={preset}
							input={{
								name: field.name,
								checked: field.value === preset.id,
								onChange: () => field.onChange(preset.id),
								onBlur: field.onBlur,
								ref: preset.id === focusChoice ? field.ref : undefined,
							}}
						/>
					))}
				</div>
			</fieldset>
			{loadingPresets && (
				<output className="sr-only">Carregando sistemas de fichas</output>
			)}
			{error && (
				<p id={`${id}-error`} role="alert" className="text-sm text-destructive">
					{error}
				</p>
			)}
			{presetError && (
				<div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
					<p>Não foi possível carregar os sistemas.</p>
					<Button
						type="button"
						variant="ghost"
						className="h-8 px-3 underline underline-offset-4"
						onClick={onRetryPresets}
					>
						Tentar novamente
					</Button>
				</div>
			)}
			{field.value === "custom" && (
				<FormField
					id={`${id}-systemName`}
					label="Nome do sistema"
					error={errors.systemName?.message}
				>
					<Input
						id={`${id}-systemName`}
						maxLength={120}
						aria-invalid={!!errors.systemName}
						aria-describedby={fieldDescription(
							`${id}-systemName`,
							errors.systemName?.message,
						)}
						{...form.register("systemName")}
					/>
				</FormField>
			)}
		</div>
	);
}

function SystemChoice({
	user,
	preset,
	input,
}: {
	user: MesaApiUser;
	preset: Pick<Preset, "id" | "name" | "coverImageUrl">;
	input: ComponentPropsWithRef<"input">;
}) {
	const cover = useCoverImage(user, preset.coverImageUrl);
	const reducedMotion = useReducedMotion();
	const x = useSpring(0, { stiffness: 260, damping: 28 });
	const y = useSpring(0, { stiffness: 260, damping: 28 });
	const Icon = preset.id === custom.id ? Plus : Dice5;
	return (
		<motion.label
			className="group relative grid aspect-4/3 min-w-0 cursor-pointer place-items-center overflow-hidden rounded-xl border border-border bg-linear-to-br from-[#655143] to-[#372e28] text-white hover:z-10 focus-within:z-10 focus-within:ring-2 focus-within:ring-ring has-checked:border-[#c99a62] has-checked:ring-1 has-checked:ring-[#c99a62]"
			whileHover={reducedMotion ? undefined : { scale: 1.035 }}
			transition={{ duration: 0.18 }}
			onPointerMove={(event) => {
				if (!cover || reducedMotion || event.pointerType !== "mouse") return;
				const { left, top, width, height } =
					event.currentTarget.getBoundingClientRect();
				x.set(((event.clientX - left) / width - 0.5) * -14);
				y.set(((event.clientY - top) / height - 0.5) * -12);
			}}
			onPointerLeave={() => {
				x.set(0);
				y.set(0);
			}}
			title={preset.name}
		>
			<input type="radio" value={preset.id} className="sr-only" {...input} />
			{cover ? (
				<motion.img
					src={cover}
					alt=""
					draggable={false}
					style={{ x, y }}
					className="pointer-events-none absolute inset-0 size-full object-cover motion-safe:scale-115"
				/>
			) : (
				<Icon
					className="size-7 -translate-y-2 text-[#f1d9b8] sm:size-8"
					strokeWidth={1.5}
					aria-hidden="true"
				/>
			)}
			<span
				aria-hidden="true"
				className="pointer-events-none absolute inset-x-0 bottom-0 h-2/3 bg-linear-to-t from-black/90 to-transparent"
			/>
			<span className="absolute inset-x-0 bottom-0 line-clamp-2 px-2.5 pt-4 pb-2.5 text-sm leading-snug font-semibold break-words sm:px-3">
				{preset.name}
			</span>
			<span
				aria-hidden="true"
				className="absolute top-2 right-2 hidden size-6 place-items-center rounded-full bg-[#f4e4c9] text-[#49331b] group-has-checked:grid"
			>
				<Check className="size-4" />
			</span>
		</motion.label>
	);
}
