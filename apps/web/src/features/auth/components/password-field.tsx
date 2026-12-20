import { Eye, EyeOff } from "lucide-react";
import { useState } from "react";
import type { UseFormRegisterReturn } from "react-hook-form";
import { Input } from "@/components/ui/input";
import { FormField, fieldDescription } from "./form-field";

export function PasswordField({
	field,
	error,
	newPassword = false,
	id = "password",
	label = "Senha",
}: {
	field: UseFormRegisterReturn;
	error?: string;
	newPassword?: boolean;
	id?: string;
	label?: string;
}) {
	const [visible, setVisible] = useState(false);
	return (
		<FormField id={id} label={label} error={error}>
			<div className="relative">
				<Input
					id={id}
					type={visible ? "text" : "password"}
					autoComplete={newPassword ? "new-password" : "current-password"}
					required
					aria-invalid={!!error}
					aria-describedby={fieldDescription(id, error)}
					className="pr-12"
					{...field}
				/>
				<button
					type="button"
					aria-label={visible ? "Ocultar senha" : "Mostrar senha"}
					aria-pressed={visible}
					onClick={() => setVisible((value) => !value)}
					className="absolute top-0 right-0 flex size-11 items-center justify-center rounded-full text-muted-foreground hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring outline-none"
				>
					{visible ? (
						<EyeOff aria-hidden="true" className="size-4" />
					) : (
						<Eye aria-hidden="true" className="size-4" />
					)}
				</button>
			</div>
		</FormField>
	);
}
