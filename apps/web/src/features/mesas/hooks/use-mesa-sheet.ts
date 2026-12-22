import { useQuery } from "@tanstack/react-query";
import { getMesaSheet, type MesaApiUser } from "../mesas-api";

export function mesaSheetKey(user: MesaApiUser, mesaId: string) {
	return ["mesa", user.uid, mesaId, "ficha"];
}

export function useMesaSheet(
	user: MesaApiUser,
	mesaId: string,
	enabled = true,
) {
	return useQuery({
		queryKey: mesaSheetKey(user, mesaId),
		queryFn: ({ signal }) => getMesaSheet(user, mesaId, signal),
		enabled,
		retry: false,
	});
}
