import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, Globe2, LockKeyhole } from "lucide-react";
import { useId } from "react";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { authErrorMessage } from "@/features/auth/auth-api";
import { FormField } from "@/features/auth/components/form-field";
import type { MesaPreview } from "../mesas-api";
import { inviteFormSchema } from "../schemas/mesas.schema";

export function InviteMesaForm({
	initialCode,
	preview,
	busy,
	error,
	onPreview,
	onRequest,
	onBack,
}: {
	initialCode: string;
	preview?: MesaPreview;
	busy: boolean;
	error: unknown;
	onPreview: (code: string) => void;
	onRequest: () => void;
	onBack: () => void;
}) {
	const id = useId();
	const form = useForm({
		resolver: zodResolver(inviteFormSchema),
		defaultValues: { code: initialCode },
	});
	const message = form.formState.errors.code?.message;
	return (
		<div className="grid gap-4">
			{preview ? (
				<>
					<MesaInvitePreview preview={preview} />
					<p className="text-sm text-muted-foreground">
						Sua participação depende da aprovação de quem mestra a mesa.
					</p>
					{error != null && (
						<p role="alert" className="text-sm text-destructive">
							{authErrorMessage(error)}
						</p>
					)}
					<div className="flex flex-wrap justify-between gap-2">
						<Button
							type="button"
							variant="ghost"
							disabled={busy}
							onClick={onBack}
						>
							<ArrowLeft aria-hidden="true" /> Voltar
						</Button>
						<Button type="button" disabled={busy} onClick={onRequest}>
							{busy ? "Enviando…" : "Solicitar entrada"}
						</Button>
					</div>
				</>
			) : (
				<form
					className="grid gap-4"
					onSubmit={form.handleSubmit(({ code }) => onPreview(code))}
				>
					<FormField id={id} label="Código ou link de convite" error={message}>
						<Input
							id={id}
							autoComplete="off"
							autoCapitalize="characters"
							spellCheck={false}
							placeholder="Ex. K7M4Q-X9R2T"
							aria-invalid={!!message}
							aria-describedby={message ? `${id}-error` : undefined}
							disabled={busy}
							{...form.register("code")}
						/>
					</FormField>
					{error != null && (
						<p role="alert" className="text-sm text-destructive">
							{authErrorMessage(error)}
						</p>
					)}
					<Button type="submit" className="justify-self-end" disabled={busy}>
						{busy ? "Verificando…" : "Ver convite"}
					</Button>
				</form>
			)}
		</div>
	);
}

export function MesaInvitePreview({ preview }: { preview: MesaPreview }) {
	const Visibility = preview.visibility === "private" ? LockKeyhole : Globe2;
	return (
		<div className="grid gap-2 rounded-xl border border-border bg-background p-3">
			<p className="flex items-center gap-2 text-xs text-muted-foreground">
				<Visibility className="size-3.5" aria-hidden="true" />{" "}
				{preview.systemName}
			</p>
			<h3 className="wrap-break-word text-sm font-semibold">{preview.name}</h3>
			{preview.description && (
				<p className="max-h-36 overflow-y-auto whitespace-pre-wrap wrap-break-word text-sm text-muted-foreground">
					{preview.description}
				</p>
			)}
			{preview.adultsOnly && <p className="text-sm">Somente 18+</p>}
			{preview.usesAi && <p className="text-sm">Usa conteúdo gerado por IA</p>}
			{preview.contentWarning && (
				<p className="wrap-break-word text-sm">
					<strong>Avisos de conteúdo</strong>
					<br />
					{preview.contentWarning}
				</p>
			)}
		</div>
	);
}
