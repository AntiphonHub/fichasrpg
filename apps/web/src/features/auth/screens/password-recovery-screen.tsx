import { zodResolver } from "@hookform/resolvers/zod";
import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { InputOTP } from "@/components/ui/input-otp";
import { AuthErrorMessage, SubmitButton } from "../components/auth-actions";
import { AuthLayout } from "../components/auth-layout";
import { FormField, fieldDescription } from "../components/form-field";
import { PasswordField } from "../components/password-field";
import {
	type RecoveryCodeInput,
	type RecoveryEmailInput,
	type ResetPasswordInput,
	recoveryCodeSchema,
	recoveryEmailSchema,
	resetPasswordSchema,
} from "../schemas/auth.schema";

type FormProps<T> = {
	onSubmit: (input: T) => void;
	busy: boolean;
	error: unknown;
};

function BackToLogin() {
	return (
		<p className="mt-5 text-center text-sm text-muted-foreground">
			<Link
				to="/login"
				className="rounded-sm font-medium text-foreground underline underline-offset-4 focus-visible:ring-2 focus-visible:ring-ring"
			>
				Voltar para o login
			</Link>
		</p>
	);
}

export function RecoveryEmailScreen({
	initialEmail,
	onSubmit,
	busy,
	error,
}: FormProps<RecoveryEmailInput> & { initialEmail: string }) {
	const {
		register,
		handleSubmit,
		formState: { errors },
	} = useForm<RecoveryEmailInput>({
		resolver: zodResolver(recoveryEmailSchema),
		defaultValues: { email: initialEmail },
	});
	return (
		<AuthLayout
			title="Recuperar sua senha"
			description="Informe o email da sua conta para receber a recuperação."
		>
			<form
				noValidate
				onSubmit={handleSubmit(onSubmit)}
				className="grid gap-5"
				aria-busy={busy}
			>
				<FormField id="email" label="Email" error={errors.email?.message}>
					<Input
						id="email"
						type="email"
						autoComplete="email"
						autoCapitalize="none"
						required
						disabled={busy}
						aria-invalid={!!errors.email}
						aria-describedby={fieldDescription("email", errors.email?.message)}
						placeholder="voce@exemplo.com"
						{...register("email")}
					/>
				</FormField>
				<AuthErrorMessage error={error} />
				<SubmitButton busy={busy}>Enviar email de recuperação</SubmitButton>
			</form>
			<BackToLogin />
		</AuthLayout>
	);
}

export function RecoveryCodeScreen({
	onSubmit,
	busy,
	error,
	resendBusy,
	resendAt,
	onResend,
	onRestart,
}: FormProps<RecoveryCodeInput> & {
	resendBusy: boolean;
	resendAt: number;
	onResend: () => void;
	onRestart: () => void;
}) {
	const {
		control,
		handleSubmit,
		formState: { errors },
	} = useForm<RecoveryCodeInput>({
		resolver: zodResolver(recoveryCodeSchema),
		defaultValues: { code: "" },
	});
	const [remaining, setRemaining] = useState(() =>
		Math.max(0, Math.ceil((resendAt - Date.now()) / 1_000)),
	);
	useEffect(() => {
		const update = () => {
			const seconds = Math.max(0, Math.ceil((resendAt - Date.now()) / 1_000));
			setRemaining(seconds);
			if (seconds === 0) clearInterval(timer);
		};
		const timer = setInterval(update, 1_000);
		update();
		return () => clearInterval(timer);
	}, [resendAt]);
	return (
		<AuthLayout
			title="Verifique seu email"
			description="Se houver uma conta com esse email, você receberá um código de 6 dígitos."
		>
			<form
				noValidate
				onSubmit={handleSubmit(onSubmit)}
				className="grid gap-5"
				aria-busy={busy}
			>
				<FormField
					id="code"
					label="Código de recuperação"
					error={errors.code?.message}
				>
					<Controller
						name="code"
						control={control}
						render={({ field }) => (
							<InputOTP
								id="code"
								value={field.value}
								onChange={field.onChange}
								onBlur={field.onBlur}
								inputRef={field.ref}
								disabled={busy || resendBusy}
								invalid={!!errors.code}
								describedBy={fieldDescription("code", errors.code?.message)}
							/>
						)}
					/>
				</FormField>
				<AuthErrorMessage error={error} />
				<SubmitButton busy={busy} disabled={resendBusy}>
					Verificar código
				</SubmitButton>
			</form>
			<Button
				type="button"
				variant="outline"
				className="mt-3 w-full"
				disabled={busy || resendBusy || remaining > 0}
				onClick={onResend}
			>
				{resendBusy
					? "Enviando..."
					: remaining > 0
						? `Reenviar código em ${remaining}s`
						: "Reenviar código"}
			</Button>
			<Button
				type="button"
				variant="ghost"
				className="mt-2 w-full text-muted-foreground"
				disabled={busy || resendBusy}
				onClick={onRestart}
			>
				Alterar email
			</Button>
			<BackToLogin />
		</AuthLayout>
	);
}

export function RecoveryPasswordScreen({
	onSubmit,
	busy,
	error,
	onRestart,
}: FormProps<ResetPasswordInput> & { onRestart?: () => void }) {
	const {
		register,
		handleSubmit,
		formState: { errors },
	} = useForm<ResetPasswordInput>({
		resolver: zodResolver(resetPasswordSchema),
		defaultValues: { password: "", confirmPassword: "" },
	});
	return (
		<AuthLayout
			title="Definir nova senha"
			description="Escolha uma nova senha para acessar sua conta."
		>
			<form
				noValidate
				onSubmit={handleSubmit(onSubmit)}
				className="grid gap-5"
				aria-busy={busy}
			>
				<fieldset disabled={busy} className="grid min-w-0 gap-5">
					<legend className="sr-only">Nova senha</legend>
					<PasswordField
						label="Nova senha"
						field={register("password")}
						error={errors.password?.message}
						newPassword
					/>
					<PasswordField
						id="confirmPassword"
						label="Confirmar nova senha"
						field={register("confirmPassword")}
						error={errors.confirmPassword?.message}
						newPassword
					/>
				</fieldset>
				<AuthErrorMessage error={error} />
				<SubmitButton busy={busy}>Redefinir senha</SubmitButton>
			</form>
			{!busy &&
				(onRestart ? (
					<Button
						type="button"
						variant="ghost"
						className="mt-3 w-full text-muted-foreground"
						onClick={onRestart}
					>
						Solicitar outro código
					</Button>
				) : (
					<Button
						asChild
						variant="ghost"
						className="mt-3 w-full text-muted-foreground"
					>
						<Link to="/recuperar-senha">Solicitar nova recuperação</Link>
					</Button>
				))}
			<BackToLogin />
		</AuthLayout>
	);
}

export function RecoveryLinkErrorScreen({
	error,
	onRetry,
}: {
	error: unknown;
	onRetry?: () => void;
}) {
	return (
		<AuthLayout title="Não foi possível redefinir a senha">
			<div className="grid gap-4">
				<AuthErrorMessage error={error} />
				{onRetry && (
					<Button type="button" variant="outline" onClick={onRetry}>
						Tentar novamente
					</Button>
				)}
				<Button asChild>
					<Link to="/recuperar-senha">Solicitar outro link</Link>
				</Button>
			</div>
			<BackToLogin />
		</AuthLayout>
	);
}

export function RecoveryLinkLoadingScreen() {
	return (
		<AuthLayout title="Aguarde">
			<output className="block text-sm text-muted-foreground">
				Verificando o link de recuperação...
			</output>
		</AuthLayout>
	);
}

export function RecoverySuccessScreen() {
	return (
		<AuthLayout
			title="Senha redefinida"
			description="Sua senha foi alterada. Entre novamente com a nova senha."
		>
			<Button asChild className="w-full">
				<Link to="/login">Voltar para o login</Link>
			</Button>
		</AuthLayout>
	);
}
