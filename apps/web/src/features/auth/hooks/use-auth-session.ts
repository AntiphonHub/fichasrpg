import { useQuery } from "@tanstack/react-query";
import { getSession } from "../auth-api";
import { useAuth } from "../contexts/auth-context";

export function useAuthSession() {
	const { user, ready } = useAuth();
	const session = useQuery({
		queryKey: ["auth-session", user?.uid],
		queryFn: () => {
			if (!user) throw new Error("Sessão indisponível");
			return getSession(user);
		},
		enabled: ready && !!user,
		retry: false,
		staleTime: 30_000,
	});
	return { user, ready, session };
}
