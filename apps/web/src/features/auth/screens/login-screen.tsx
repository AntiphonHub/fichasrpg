import { zodResolver } from "@hookform/resolvers/zod";
import { Link } from "@tanstack/react-router";
import { useForm } from "react-hook-form";
import { Input } from "@/components/ui/input";
import {
	AuthErrorMessage,
	FormDivider,
	GoogleButton,
	SubmitButton,
} from "../components/auth-actions";
import { AuthLayout } from "../components/auth-layout";
import { FormField, fieldDescription } from "../components/form-field";
import { PasswordField } from "../components/password-field";
import { type LoginInput, loginSchema } from "../schemas/auth.schema";

export function LoginScreen({
	onSubmit,
	onGoogle,
	busy,
	googleBusy,
	error,
}: {
	onSubmit: (data: LoginInput) => void;
	onGoogle: () => void;
	busy: boolean;
	googleBusy: boolean;
	error: unknown;
}) {
	const {
		register,
		handleSubmit,
		formState: { errors },
	} = useForm<LoginInput>({
		resolver: zodResolver(loginSchema),
		defaultValues: { email: "", password: "" },
	});
	return (
		<AuthLayout
			title="Entrar na sua conta"
			description="Acesse suas fichas e campanhas."
		>
			<form
				noValidate
				onSubmit={handleSubmit(onSubmit)}
				className="grid gap-5"
				aria-busy={busy}
			>
				<fieldset disabled={busy || googleBusy} className="grid min-w-0 gap-5">
					<legend className="sr-only">Dados de acesso</legend>
					<FormField id="email" label="Email" error={errors.email?.message}>
						<Input
							id="email"
							type="email"
							autoComplete="email"
							autoCapitalize="none"
							placeholder="voce@exemplo.com"
							required
							aria-invalid={!!errors.email}
							aria-describedby={fieldDescription(
								"email",
								errors.email?.message,
							)}
							{...register("email")}
						/>
					</FormField>
					<PasswordField
						field={register("password")}
						error={errors.password?.message}
					/>
					<Link
						to="/recuperar-senha"
						className="-mt-2 justify-self-end rounded-sm text-sm font-medium text-muted-foreground underline underline-offset-4 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
					>
						Esqueci minha senha
					</Link>
				</fieldset>
				<AuthErrorMessage error={error} />
				<SubmitButton busy={busy} disabled={googleBusy}>
					Entrar
				</SubmitButton>
			</form>
			<div className="mt-5 grid gap-5">
				<FormDivider />
				<GoogleButton busy={googleBusy} disabled={busy} onClick={onGoogle} />
			</div>
			<p className="mt-6 text-center text-sm text-muted-foreground">
				Ainda não tem conta?{" "}
				<Link
					to="/cadastro"
					className="font-medium text-foreground underline underline-offset-4 focus-visible:ring-2 focus-visible:ring-ring rounded-sm"
				>
					Criar conta
				</Link>
			</p>
		</AuthLayout>
	);
}
