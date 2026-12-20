import type { ReactNode } from "react";
import { Label } from "@/components/ui/label";

export function FormField({
	id,
	label,
	error,
	hint,
	children,
}: {
	id: string;
	label: string;
	error?: string;
	hint?: string;
	children: ReactNode;
}) {
	return (
		<div className="grid min-w-0 gap-2">
			<Label htmlFor={id}>{label}</Label>
			{children}
			{hint && (
				<p
					id={`${id}-hint`}
					className="text-xs leading-relaxed text-muted-foreground"
				>
					{hint}
				</p>
			)}
			{error && (
				<p
					id={`${id}-error`}
					role="alert"
					className="text-xs font-medium text-destructive"
				>
					{error}
				</p>
			)}
		</div>
	);
}

export function fieldDescription(id: string, error?: string, hint?: string) {
	return (
		[hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(" ") ||
		undefined
	);
}
