import { LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AuthErrorMessage } from "../components/auth-actions";
import { AuthLayout } from "../components/auth-layout";
import type { Profile } from "../types/auth";

export function SessionLoadingScreen() {
	return (
		<AuthLayout title="Aguarde">
			<output className="flex items-center gap-2 text-sm text-muted-foreground">
				<LoaderCircle
					aria-hidden="true"
					className="size-4 animate-spin motion-reduce:animate-none"
				/>
				Verificando sua sessão...
			</output>
		</AuthLayout>
	);
}

export function SessionErrorScreen({
	error,
	onRetry,
	onSignOut,
	retrying,
}: {
	error: unknown;
	onRetry: () => void;
	onSignOut: () => void;
	retrying: boolean;
}) {
	return (
		<AuthLayout title="Não foi possível acessar sua conta">
			<div className="grid gap-3">
				<AuthErrorMessage error={error} />
				<Button onClick={onRetry} disabled={retrying}>
					Tentar novamente
				</Button>
				<Button variant="outline" onClick={onSignOut}>
					Sair da conta
				</Button>
			</div>
		</AuthLayout>
	);
}

export function SessionScreen({
	profile,
	onSignOut,
	signingOut,
	error,
}: {
	profile: Profile;
	onSignOut: () => void;
	signingOut: boolean;
	error: unknown;
}) {
	return (
		<AuthLayout
			title={`Olá, ${profile.displayName}!`}
			description={`@${profile.username}`}
		>
			<p className="mb-5 text-sm text-muted-foreground">
				Você está na sua conta.
			</p>
			<AuthErrorMessage error={error} />
			<Button
				variant="outline"
				className="mt-3 w-full"
				disabled={signingOut}
				onClick={onSignOut}
			>
				Sair da conta
			</Button>
		</AuthLayout>
	);
}
