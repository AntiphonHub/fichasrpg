import { LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AuthErrorMessage } from "../components/auth-actions";
import { AuthLayout } from "../components/auth-layout";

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
