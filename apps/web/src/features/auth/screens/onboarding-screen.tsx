import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { AuthApiError } from "../auth-api";
import { AuthErrorMessage, SubmitButton } from "../components/auth-actions";
import { AuthLayout } from "../components/auth-layout";
import { BirthDateField, ProfileFields } from "../components/profile-fields";
import {
	emptyProfile,
	type ProfileInput,
	profileSchema,
} from "../schemas/auth.schema";

export function OnboardingScreen({
	initialValues,
	onSubmit,
	onSignOut,
	busy,
	signingOut,
	error,
}: {
	initialValues?: Partial<ProfileInput>;
	onSubmit: (data: ProfileInput) => void;
	onSignOut: () => void;
	busy: boolean;
	signingOut: boolean;
	error: unknown;
}) {
	const {
		register,
		handleSubmit,
		setError,
		formState: { errors },
	} = useForm<ProfileInput>({
		resolver: zodResolver(profileSchema),
		defaultValues: { ...emptyProfile, ...initialValues },
	});
	const usernameTaken =
		error instanceof AuthApiError && error.code === "USERNAME_TAKEN";
	useEffect(() => {
		if (!(error instanceof AuthApiError)) return;
		if (error.code === "USERNAME_TAKEN") {
			setError(
				"username",
				{ type: "server", message: "Este nome de usuário já está em uso." },
				{ shouldFocus: true },
			);
		} else {
			for (const field of error.fields) {
				if (Object.hasOwn(emptyProfile, field.field)) {
					setError(field.field as keyof ProfileInput, {
						type: "server",
						message: field.message,
					});
				}
			}
		}
	}, [error, setError]);
	return (
		<AuthLayout
			title="Complete seu cadastro"
			description="Faltam alguns dados para finalizar sua conta."
		>
			<form
				noValidate
				onSubmit={handleSubmit(onSubmit)}
				className="grid gap-5"
				aria-busy={busy}
			>
				<fieldset disabled={busy || signingOut} className="grid min-w-0 gap-5">
					<legend className="sr-only">Dados do perfil</legend>
					<ProfileFields
						errors={errors}
						fields={{
							displayName: register("displayName"),
							username: register("username"),
							pronouns: register("pronouns"),
						}}
					/>
					<BirthDateField
						field={register("birthDate")}
						error={errors.birthDate?.message}
					/>
				</fieldset>
				<AuthErrorMessage error={usernameTaken ? null : error} />
				<SubmitButton busy={busy} disabled={signingOut}>
					Concluir cadastro
				</SubmitButton>
			</form>
			<Button
				type="button"
				variant="ghost"
				className="mt-3 w-full text-muted-foreground"
				disabled={busy || signingOut}
				onClick={onSignOut}
			>
				Sair da conta
			</Button>
		</AuthLayout>
	);
}
