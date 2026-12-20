import type * as React from "react";
import { cn } from "@/lib/utils";

export function Input({
	className,
	type,
	...props
}: React.ComponentProps<"input">) {
	return (
		<input
			data-slot="input"
			type={type}
			className={cn(
				"h-11 w-full min-w-0 rounded-2xl border border-input bg-field px-4 text-base outline-none transition-colors placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/40 disabled:opacity-50 aria-invalid:border-destructive md:text-sm",
				className,
			)}
			{...props}
		/>
	);
}
