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
import { BirthDateField, ProfileFields } from "../components/profile-fields";
import {
	emptyProfile,
	type RegistrationInput,
	registrationSchema,
} from "../schemas/auth.schema";

export function RegistrationScreen({
	onSubmit,
	onGoogle,
	busy,
	googleBusy,
	error,
}: {
	onSubmit: (data: RegistrationInput) => void;
	onGoogle: () => void;
	busy: boolean;
	googleBusy: boolean;
	error: unknown;
}) {
	const {
		register,
		handleSubmit,
		formState: { errors },
	} = useForm<RegistrationInput>({
		resolver: zodResolver(registrationSchema),
		defaultValues: { ...emptyProfile, email: "", password: "" },
	});
	return (
		<AuthLayout
			title="Criar sua conta"
			description="Preencha seus dados para começar."
		>
			<div className="mb-5 grid gap-4">
				<GoogleButton busy={googleBusy} disabled={busy} onClick={onGoogle} />
				<FormDivider />
			</div>
			<form
				noValidate
				onSubmit={handleSubmit(onSubmit)}
				className="grid gap-5"
				aria-busy={busy}
			>
				<fieldset
					disabled={busy || googleBusy}
					className="grid min-w-0 gap-5"
				>
					<legend className="sr-only">Dados para criar a conta</legend>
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
					<ProfileFields
						errors={errors}
						fields={{
							displayName: register("displayName"),
							username: register("username"),
							pronouns: register("pronouns"),
						}}
					/>
					<PasswordField
						field={register("password")}
						error={errors.password?.message}
						newPassword
					/>
					<BirthDateField
						field={register("birthDate")}
						error={errors.birthDate?.message}
					/>
				</fieldset>
				<AuthErrorMessage error={error} />
				<SubmitButton busy={busy} disabled={googleBusy}>
					Criar conta
				</SubmitButton>
			</form>
			<p className="mt-5 text-center text-sm text-muted-foreground">
				Já tem uma conta?{" "}
				<Link
					to="/login"
					className="font-medium text-foreground underline underline-offset-4 focus-visible:ring-2 focus-visible:ring-ring rounded-sm"
				>
					Entrar
				</Link>
			</p>
		</AuthLayout>
	);
}
