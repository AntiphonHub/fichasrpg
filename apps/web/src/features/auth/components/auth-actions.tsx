import { LoaderCircle } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { authErrorMessage } from "../auth-api";

export function SubmitButton({
	busy,
	children,
	disabled,
}: {
	busy: boolean;
	children: ReactNode;
	disabled?: boolean;
}) {
	return (
		<Button
			type="submit"
			className="w-full"
			disabled={busy || disabled}
			aria-busy={busy}
		>
			{busy && (
				<LoaderCircle
					aria-hidden="true"
					className="animate-spin motion-reduce:animate-none"
				/>
			)}
			{children}
		</Button>
	);
}

export function GoogleButton({
	busy,
	disabled,
	onClick,
}: {
	busy: boolean;
	disabled?: boolean;
	onClick: () => void;
}) {
	return (
		<Button
			variant="outline"
			type="button"
			className="w-full"
			disabled={busy || disabled}
			aria-busy={busy}
			onClick={onClick}
		>
			{busy ? (
				<LoaderCircle
					aria-hidden="true"
					className="animate-spin motion-reduce:animate-none"
				/>
			) : (
				<svg
					aria-hidden="true"
					viewBox="0 0 48 48"
					xmlns="http://www.w3.org/2000/svg"
				>
					<path
						fill="#4285F4"
						d="M43.61 24.46c0-1.36-.12-2.66-.35-3.92H24v7.42h11.02a9.42 9.42 0 0 1-4.09 6.18v5.14h6.63c3.88-3.57 6.05-8.82 6.05-14.82Z"
					/>
					<path
						fill="#34A853"
						d="M24 44c5.4 0 9.93-1.79 13.56-4.72l-6.63-5.14c-1.78 1.19-4.05 1.91-6.93 1.91-5.22 0-9.65-3.52-11.24-8.26H5.93v5.3A20 20 0 0 0 24 44Z"
					/>
					<path
						fill="#FBBC05"
						d="M12.76 27.79a12.05 12.05 0 0 1 0-7.58v-5.3H5.93a20 20 0 0 0 0 18.18l6.83-5.3Z"
					/>
					<path
						fill="#EA4335"
						d="M24 11.95c2.95 0 5.59 1.01 7.68 3.02l5.75-5.75A19.18 19.18 0 0 0 24 4 20 20 0 0 0 5.93 14.91l6.83 5.3c1.59-4.74 6.02-8.26 11.24-8.26Z"
					/>
				</svg>
			)}
			Continuar com Google
		</Button>
	);
}

export function FormDivider() {
	return (
		<div className="flex items-center gap-3 text-xs text-muted-foreground">
			<span aria-hidden="true" className="h-px flex-1 bg-border" />
			ou
			<span aria-hidden="true" className="h-px flex-1 bg-border" />
		</div>
	);
}

export function AuthErrorMessage({ error }: { error: unknown }) {
	if (!error) return null;
	return (
		<p role="alert" className="text-sm text-destructive">
			{authErrorMessage(error)}
		</p>
	);
}
