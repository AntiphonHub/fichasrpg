import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { getCoverImage, type MesaApiUser } from "../mesas-api";

export function useObjectUrl(blob?: Blob | null) {
	const [url, setUrl] = useState<string>();
	useEffect(() => {
		if (!blob) {
			setUrl(undefined);
			return;
		}
		const next = URL.createObjectURL(blob);
		setUrl(next);
		return () => URL.revokeObjectURL(next);
	}, [blob]);
	return url;
}

export function useCoverImage(user: MesaApiUser, path: string | null) {
	const cover = useQuery({
		queryKey: ["cover-image", user.uid, path],
		queryFn: ({ signal }) => getCoverImage(user, path ?? "", signal),
		enabled: !!path,
		retry: false,
		staleTime: 60_000,
	});
	return useObjectUrl(cover.data);
}
