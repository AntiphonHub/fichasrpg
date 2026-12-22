import { ImagePlus, Sparkles, UserRoundCheck, X } from "lucide-react";
import { useId, useState } from "react";
import { useController, useFormContext } from "react-hook-form";
import { Button } from "@/components/ui/button";
import {
	FormField,
	fieldDescription,
} from "@/features/auth/components/form-field";
import { cn } from "@/lib/utils";
import { useObjectUrl } from "../hooks/use-cover-image";
import type { CreateMesaInput } from "../schemas/mesas.schema";

const contentOptions = [
	{
		name: "adultsOnly",
		title: "Somente 18+",
		description: "Permitir apenas jogadores maiores de idade.",
		icon: UserRoundCheck,
	},
	{
		name: "usesAi",
		title: "Usa conteúdo gerado por IA",
		description: "Avisar quem quiser participar.",
		icon: Sparkles,
	},
] as const;

export function MesaContentStep({ disabled }: { disabled: boolean }) {
	const id = useId();
	const form = useFormContext<CreateMesaInput>();
	const error = form.formState.errors.contentWarning?.message;
	return (
		<div className="grid gap-5">
			<div className="grid gap-2.5">
				{contentOptions.map(({ name, title, description, icon: Icon }) => (
					<label
						key={name}
						className="group flex cursor-pointer items-center gap-3 rounded-xl border border-border bg-background p-3.5 transition-colors has-checked:border-[#9c713c] has-checked:bg-[light-dark(#f8f0e4,#3c2e24)]"
					>
						<Icon
							aria-hidden="true"
							className="size-5 shrink-0 text-muted-foreground"
						/>
						<span className="grid flex-1 gap-0.5">
							<span className="text-sm font-semibold">{title}</span>
							<span className="text-sm text-muted-foreground">
								{description}
							</span>
						</span>
						<input
							{...form.register(name)}
							type="checkbox"
							className="peer sr-only"
							aria-label={title}
						/>
						<span
							aria-hidden="true"
							className="relative h-5 w-9 shrink-0 rounded-full border border-input bg-accent transition-colors peer-checked:border-[#8d632f] peer-checked:bg-[#8d632f] peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ring"
						>
							<span className="absolute top-0.5 left-0.5 size-3.5 rounded-full bg-muted-foreground transition-transform group-has-checked:translate-x-4 group-has-checked:bg-white" />
						</span>
					</label>
				))}
			</div>
			<FormField
				id={`${id}-warning`}
				label="Avisos de conteúdo (opcional)"
				error={error}
			>
				<textarea
					id={`${id}-warning`}
					{...form.register("contentWarning")}
					rows={3}
					maxLength={1000}
					placeholder="Ex. Violência gráfica, claustrofobia"
					aria-invalid={!!error}
					aria-describedby={fieldDescription(`${id}-warning`, error)}
					className="w-full resize-y rounded-xl border border-input bg-field px-3 py-2.5 text-base outline-none focus-visible:ring-2 focus-visible:ring-ring sm:text-sm"
				/>
			</FormField>
			<MesaCoverField disabled={disabled} />
		</div>
	);
}

const coverFormats = ["image/png", "image/jpeg", "image/webp"];
const coverHint = "PNG, JPEG ou WebP de até 5 MiB.";

function MesaCoverField({ disabled }: { disabled: boolean }) {
	const id = useId();
	const { field, fieldState } = useController<CreateMesaInput, "coverImage">({
		name: "coverImage",
	});
	const { setValue } = useFormContext<CreateMesaInput>();
	const [dragging, setDragging] = useState(false);
	const file = field.value;
	const preview = useObjectUrl(file && !fieldState.invalid ? file : null);
	const error = fieldState.error?.message;
	const updateCover = (next: File | null) =>
		setValue("coverImage", next, { shouldDirty: true, shouldValidate: true });
	return (
		<FormField
			id={id}
			label="Imagem de capa (opcional)"
			hint={coverHint}
			error={error}
		>
			<label
				className={cn(
					"grid min-h-24 cursor-pointer place-items-center gap-2 rounded-xl border border-dashed border-input bg-field px-3 py-4 text-center text-sm transition-colors hover:border-[#9c713c] focus-within:ring-2 focus-within:ring-ring",
					dragging && "border-[#9c713c] bg-[light-dark(#f8f0e4,#3c2e24)]",
				)}
				onDragOver={(event) => {
					if (!event.dataTransfer.types.includes("Files")) return;
					event.preventDefault();
					if (disabled) return;
					event.dataTransfer.dropEffect = "copy";
					setDragging(true);
				}}
				onDragLeave={(event) => {
					if (
						!(
							event.relatedTarget instanceof Node &&
							event.currentTarget.contains(event.relatedTarget)
						)
					)
						setDragging(false);
				}}
				onDrop={(event) => {
					event.preventDefault();
					setDragging(false);
					const droppedFile = event.dataTransfer.files[0];
					if (droppedFile && !disabled) updateCover(droppedFile);
				}}
			>
				<input
					id={id}
					ref={field.ref}
					name={field.name}
					type="file"
					accept={coverFormats.join(",")}
					className="sr-only"
					aria-invalid={!!error}
					aria-describedby={fieldDescription(id, error, coverHint)}
					onBlur={field.onBlur}
					onChange={(event) => {
						const selectedFile = event.currentTarget.files?.[0];
						if (selectedFile) updateCover(selectedFile);
						event.currentTarget.value = "";
					}}
				/>
				<ImagePlus
					aria-hidden="true"
					className="size-5 text-muted-foreground"
				/>
				<span className="text-muted-foreground">
					Arraste uma imagem ou{" "}
					<span className="font-semibold text-foreground underline underline-offset-2">
						{file ? "escolha outra" : "clique para escolher"}
					</span>
				</span>
			</label>
			{file && (
				<div className="flex items-center gap-3 rounded-xl border border-border p-2">
					{preview && (
						<img
							alt=""
							src={preview}
							className="h-11 w-16 shrink-0 rounded-md object-cover"
						/>
					)}
					<output
						className="min-w-0 flex-1 truncate px-1 text-sm"
						title={file.name}
					>
						{file.name}
					</output>
					<Button
						type="button"
						variant="ghost"
						className="size-9 shrink-0 p-0"
						aria-label="Remover imagem de capa"
						onClick={() => updateCover(null)}
					>
						<X aria-hidden="true" />
					</Button>
				</div>
			)}
		</FormField>
	);
}
