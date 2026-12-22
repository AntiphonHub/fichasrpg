import { Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { useContext } from "react";
import { Button } from "@/components/ui/button";
import { MesaWorkspaceContext } from "../contexts/mesa-workspace-context";

export const mesaPageClass =
	"mx-auto grid w-full max-w-6xl gap-6 px-5 pb-8 lg:gap-8 lg:px-8 lg:pt-7";

export function BackToMesas() {
	const workspace = useContext(MesaWorkspaceContext);
	const role =
		workspace && workspace.user.uid !== workspace.mesa.masterUid
			? "player"
			: "master";
	return (
		<Button
			asChild
			variant="ghost"
			className="-ml-2 h-9 w-fit px-2 text-muted-foreground"
		>
			<Link to="/mesas" search={{ aba: role, convite: undefined }}>
				<ArrowLeft aria-hidden="true" /> Minhas mesas
			</Link>
		</Button>
	);
}
