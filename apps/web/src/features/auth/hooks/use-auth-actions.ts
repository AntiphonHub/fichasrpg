import { useMutation } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { GoogleAuthProvider, signInWithPopup, signOut } from "firebase/auth";
import { requireFirebaseAuth } from "@/config/firebase";

export function useGoogleSignIn() {
	const navigate = useNavigate();
	return useMutation({
		mutationFn: async () => {
			const provider = new GoogleAuthProvider();
			provider.setCustomParameters({ prompt: "select_account" });
			await signInWithPopup(requireFirebaseAuth(), provider);
		},
		onSuccess: () => navigate({ to: "/", replace: true }),
	});
}

export function useSignOut() {
	const navigate = useNavigate();
	return useMutation({
		mutationFn: () => signOut(requireFirebaseAuth()),
		onSuccess: () => navigate({ to: "/login", replace: true }),
	});
}
