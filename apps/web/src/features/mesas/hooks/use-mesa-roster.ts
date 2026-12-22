import { useInfiniteQuery } from "@tanstack/react-query";
import { listMesaRows, type MesaApiUser } from "../mesas-api";

export function useMesaRoster<K extends Parameters<typeof listMesaRows>[2]>(
	user: MesaApiUser,
	id: string,
	kind: K,
	enabled = true,
) {
	return useInfiniteQuery({
		queryKey: ["mesa", user.uid, id, kind],
		queryFn: ({ pageParam, signal }) =>
			listMesaRows(user, id, kind, pageParam, signal),
		initialPageParam: null as string | null,
		getNextPageParam: (page) => page.nextCursor,
		retry: false,
		enabled,
	});
}
