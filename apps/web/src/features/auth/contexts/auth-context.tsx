import { useQueryClient } from "@tanstack/react-query";
import { onAuthStateChanged, type User } from "firebase/auth";
import {
	createContext,
	type ReactNode,
	useContext,
	useEffect,
	useState,
} from "react";
import { firebaseAuth } from "@/config/firebase";

const AuthContext = createContext<{ user: User | null; ready: boolean }>({
	user: null,
	ready: false,
});

export function AuthProvider({ children }: { children: ReactNode }) {
	const [user, setUser] = useState<User | null>(null);
	const [ready, setReady] = useState(!firebaseAuth);
	const queryClient = useQueryClient();

	useEffect(() => {
		if (!firebaseAuth) return;
		let previousUid: string | undefined;
		return onAuthStateChanged(firebaseAuth, (current) => {
			if (previousUid && previousUid !== current?.uid) {
				queryClient.removeQueries({ queryKey: ["auth-session", previousUid] });
			}
			previousUid = current?.uid;
			setUser(current);
			setReady(true);
		});
	}, [queryClient]);

	return (
		<AuthContext.Provider value={{ user, ready }}>
			{children}
		</AuthContext.Provider>
	);
}

export function useAuth() {
	return useContext(AuthContext);
}
