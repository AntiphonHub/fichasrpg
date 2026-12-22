import { createContext, useContext } from "react";
import type { MesaApiUser, MesaDetails } from "../mesas-api";

export const MesaWorkspaceContext = createContext<{
	user: MesaApiUser;
	mesa: MesaDetails;
} | null>(null);

export function useMesaWorkspace() {
	const workspace = useContext(MesaWorkspaceContext);
	if (!workspace) throw new Error("Mesa indisponível.");
	return workspace;
}
