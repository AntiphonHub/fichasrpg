import { zodResolver } from "@hookform/resolvers/zod";
import { Check, Copy, Link2, UserPlus } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useId, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { authErrorMessage } from "@/features/auth/auth-api";
import {
	FormField,
	fieldDescription,
} from "@/features/auth/components/form-field";
import {
	inviteFormSchema,
	mesaInviteUsernameSchema,
} from "../schemas/mesas.schema";

const MotionButton = motion.create(Button);

export function MesaDirectInvite({
	busy,
	error,
	onInvite,
}: {
	busy: boolean;
	error: unknown;
	onInvite: (username: string) => Promise<void>;
}) {
	const id = useId();
	const form = useForm({
		resolver: zodResolver(mesaInviteUsernameSchema),
		defaultValues: { username: "" },
	});
	const fieldError = form.formState.errors.username?.message;
	return (
		<form
			className="grid gap-3"
			noValidate
			onSubmit={form.handleSubmit(async ({ username }) => {
				const sent = await onInvite(username).then(
					() => true,
					() => false,
				);
				if (sent) form.reset();
			})}
		>
			<FormField id={id} label="Convidar por @" error={fieldError}>
				<div className="flex flex-wrap items-center gap-2">
					<Input
						id={id}
						className="min-w-0 flex-1 basis-28"
						placeholder="@usuario"
						maxLength={33}
						autoComplete="off"
						autoCapitalize="none"
						aria-invalid={!!fieldError}
						aria-describedby={fieldDescription(id, fieldError)}
						disabled={busy}
						{...form.register("username")}
					/>
					<Button type="submit" disabled={busy} className="px-3">
						<UserPlus aria-hidden="true" /> Enviar
					</Button>
				</div>
			</FormField>
			{error != null && (
				<p role="alert" className="text-sm text-destructive">
					{authErrorMessage(error)}
				</p>
			)}
		</form>
	);
}

export function MesaShareLink({
	url,
	busy,
	error,
	onChange,
}: {
	url: string | null;
	busy: boolean;
	error: unknown;
	onChange: (enabled: boolean) => void;
}) {
	const [copyResult, setCopyResult] = useState<{
		url: string;
		copied: boolean;
	}>();
	const reducedMotion = useReducedMotion();
	const inputRef = useRef<HTMLInputElement>(null);
	const parsed = url ? inviteFormSchema.safeParse({ code: url }) : undefined;
	const code = parsed?.success ? parsed.data.code : "";
	const shareUrl = code
		? new URL(
				`/mesas?convite=${encodeURIComponent(code)}`,
				window.location.origin,
			).href
		: "";
	const copied = copyResult?.url === shareUrl && copyResult.copied;
	useEffect(() => {
		if (!copyResult) return;
		const timeout = window.setTimeout(() => setCopyResult(undefined), 2500);
		return () => window.clearTimeout(timeout);
	}, [copyResult]);

	async function copyLink() {
		try {
			await navigator.clipboard.writeText(shareUrl);
			setCopyResult({ url: shareUrl, copied: true });
		} catch {
			inputRef.current?.focus();
			inputRef.current?.select();
			setCopyResult({ url: shareUrl, copied: false });
		}
	}
	return (
		<div className="grid min-w-0 gap-3">
			<h4 className="text-sm font-semibold">Link de convite</h4>
			<p className="text-sm text-muted-foreground">
				Quem tiver o link poderá pedir para entrar na mesa.
			</p>
			{shareUrl ? (
				<>
					<Input
						ref={inputRef}
						value={code}
						aria-label="Código de convite"
						className="font-mono tracking-wider"
						onFocus={(event) => event.currentTarget.select()}
						readOnly
					/>
					<div className="flex flex-wrap gap-2">
						<MotionButton
							type="button"
							variant="outline"
							className={`h-9 min-w-33 px-3 ${copied ? "border-[#a6c0ab] bg-[#a6c0ab] text-[#1c3727] hover:bg-[#b4cbb8]" : ""}`}
							whileTap={reducedMotion ? undefined : { scale: 0.94 }}
							onClick={() => {
								void copyLink();
							}}
							disabled={busy}
						>
							<AnimatePresence mode="popLayout" initial={false}>
								<motion.span
									key={copied ? "copied" : "copy"}
									initial={reducedMotion ? false : { opacity: 0, y: 4 }}
									animate={{ opacity: 1, y: 0 }}
									exit={reducedMotion ? undefined : { opacity: 0, y: -4 }}
									transition={{ duration: reducedMotion ? 0 : 0.16 }}
									className="inline-flex items-center gap-2"
								>
									{copied ? (
										<>
											<Check aria-hidden="true" /> Link copiado
										</>
									) : (
										<>
											<Copy aria-hidden="true" /> Copiar link
										</>
									)}
								</motion.span>
							</AnimatePresence>
						</MotionButton>
						<Button
							type="button"
							variant="ghost"
							className="h-9 px-3"
							onClick={() => {
								setCopyResult(undefined);
								onChange(false);
							}}
							disabled={busy}
						>
							Revogar link
						</Button>
					</div>
					<output
						className={
							copyResult?.url === shareUrl && !copyResult.copied
								? "text-sm text-muted-foreground"
								: "sr-only"
						}
					>
						{copied
							? "Link copiado."
							: copyResult?.url === shareUrl
								? "Copie o código selecionado."
								: ""}
					</output>
				</>
			) : (
				<Button
					type="button"
					variant="outline"
					className="w-fit"
					onClick={() => onChange(true)}
					disabled={busy}
				>
					<Link2 aria-hidden="true" /> Criar link
				</Button>
			)}
			{error != null && (
				<p role="alert" className="text-sm text-destructive">
					{authErrorMessage(error)}
				</p>
			)}
		</div>
	);
}
