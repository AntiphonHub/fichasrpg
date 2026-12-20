import { useMutation } from "@tanstack/react-query";
import { createFileRoute, Navigate, useNavigate } from "@tanstack/react-router";
import { signInWithEmailAndPassword } from "firebase/auth";
import { requireFirebaseAuth } from "@/config/firebase";
import { useAuth } from "@/features/auth/contexts/auth-context";
import { useGoogleSignIn } from "@/features/auth/hooks/use-auth-actions";
import type { LoginInput } from "@/features/auth/schemas/auth.schema";
import { LoginScreen } from "@/features/auth/screens/login-screen";
import { SessionLoadingScreen } from "@/features/auth/screens/session-screen";

export const Route = createFileRoute("/login")({ component: LoginRoute });

function LoginRoute() {
	const navigate = useNavigate();
	const { user, ready } = useAuth();
	const google = useGoogleSignIn();
	const login = useMutation({
		gcTime: 0,
		mutationFn: ({ email, password }: LoginInput) =>
			signInWithEmailAndPassword(requireFirebaseAuth(), email, password),
		onSuccess: () => navigate({ to: "/", replace: true }),
	});
	if (!ready) return <SessionLoadingScreen />;
	if (user && !login.isPending && !google.isPending)
		return <Navigate to="/" replace />;
	return (
		<LoginScreen
			busy={login.isPending}
			googleBusy={google.isPending}
			error={login.error || google.error}
			onSubmit={(data) => {
				google.reset();
				login.mutate(data);
			}}
			onGoogle={() => {
				login.reset();
				google.mutate();
			}}
		/>
	);
}
