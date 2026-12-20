import type { FieldErrors, UseFormRegisterReturn } from "react-hook-form";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { type ProfileInput, pronounOptions } from "../schemas/auth.schema";
import { FormField, fieldDescription } from "./form-field";

type Fields = Record<
	Exclude<keyof ProfileInput, "birthDate">,
	UseFormRegisterReturn
>;

export function BirthDateField({
	field,
	error,
}: {
	field: UseFormRegisterReturn;
	error?: string;
}) {
	return (
		<FormField
			id="birthDate"
			label="Data de nascimento"
			error={error}
		>
			<Input
				id="birthDate"
				type="date"
				autoComplete="bday"
				max={new Date().toISOString().slice(0, 10)}
				min="0001-01-01"
				required
				aria-invalid={!!error}
				aria-describedby={fieldDescription("birthDate", error)}
				{...field}
			/>
		</FormField>
	);
}

export function ProfileFields({
	fields,
	errors,
}: {
	fields: Fields;
	errors: FieldErrors<ProfileInput>;
}) {
	return (
		<>
			<FormField
				id="displayName"
				label="Como você quer ser chamado?"
				error={errors.displayName?.message}
			>
				<Input
					id="displayName"
					autoComplete="nickname"
					placeholder="Seu nome de exibição"
					maxLength={100}
					required
					aria-invalid={!!errors.displayName}
					aria-describedby={fieldDescription(
						"displayName",
						errors.displayName?.message,
					)}
					{...fields.displayName}
				/>
			</FormField>
			<FormField
				id="username"
				label="Nome de usuário"
				error={errors.username?.message}
			>
				<div className="relative">
					<span
						aria-hidden="true"
						className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-sm text-muted-foreground"
					>
						@
					</span>
					<Input
						id="username"
						autoComplete="username"
						autoCapitalize="none"
						spellCheck={false}
						placeholder="seu_usuario"
						maxLength={32}
						required
						aria-invalid={!!errors.username}
						aria-describedby={fieldDescription(
							"username",
							errors.username?.message,
							"username",
						)}
						className="pl-10"
						{...fields.username}
					/>
				</div>
			</FormField>
			<FormField
				id="pronouns"
				label="Pronomes (opcional)"
				error={errors.pronouns?.message}
			>
				<NativeSelect
					id="pronouns"
					aria-invalid={!!errors.pronouns}
					aria-describedby={fieldDescription(
						"pronouns",
						errors.pronouns?.message,
						"pronouns",
					)}
					{...fields.pronouns}
				>
					<option value="">Prefiro não informar</option>
					{pronounOptions.map((option) => (
						<option key={option.value} value={option.value}>
							{option.label}
						</option>
					))}
				</NativeSelect>
			</FormField>
		</>
	);
}
