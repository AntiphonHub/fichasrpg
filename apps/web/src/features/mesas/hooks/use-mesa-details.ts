import { useQuery } from "@tanstack/react-query";
import { getMesa, type MesaApiUser } from "../mesas-api";

export function useMesaDetails(user: MesaApiUser | null, mesaId?: string) {
	return useQuery({
		queryKey: ["mesa", user?.uid, mesaId],
		queryFn: ({ signal }) => {
			if (!user || !mesaId) throw new Error("Mesa indisponível.");
			return getMesa(user, mesaId, signal);
		},
		enabled: Boolean(user && mesaId),
		retry: false,
		staleTime: 15_000,
	});
}
