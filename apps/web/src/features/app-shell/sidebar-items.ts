import type { LinkProps } from "@tanstack/react-router";
import {
	Backpack,
	FileUser,
	ScrollText,
	ShieldAlert,
	SlidersHorizontal,
} from "lucide-react";
import type { ComponentType, Ref } from "react";
import { House } from "@/components/animate-ui/icons/house";
import { ShoppingBag } from "@/components/animate-ui/icons/shopping-bag";
import { TableDice } from "@/components/animate-ui/icons/tabletop";
import {
	ChessPawnIcon,
	type ChessPawnIconHandle,
} from "@/components/ui/chess-pawn";

type SidebarIconProps = { "aria-hidden": boolean };

type SidebarIcon =
	| { icon: ComponentType<SidebarIconProps>; animation?: never }
	| {
			icon: ComponentType<
				SidebarIconProps & { ref?: Ref<ChessPawnIconHandle> }
			>;
			animation: "imperative";
	  };

export type SidebarItem = {
	label: string;
	mobileLabel?: string;
} & SidebarIcon &
	(
		| { type: "release" | "beta"; link: Pick<LinkProps, "to" | "params"> }
		| { type: "soon"; link?: never }
	);

export const sidebarItemStatuses = {
	soon: {
		label: "Em breve",
		className: "bg-sidebar-soon-background text-sidebar-soon",
	},
	beta: {
		label: "Beta",
		className: "bg-sidebar-beta-background text-sidebar-beta",
	},
};

const home = {
	label: "Início",
	icon: House,
	type: "release",
	link: { to: "/" },
} satisfies SidebarItem;
const board = {
	label: "Tabuleiro",
	icon: ChessPawnIcon,
	animation: "imperative",
	type: "soon",
} satisfies SidebarItem;

export const sidebarItems: readonly SidebarItem[] = [
	home,
	{ label: "Mesas", icon: TableDice, type: "beta", link: { to: "/mesas" } },
	board,
	{ label: "Marketplace", icon: ShoppingBag, type: "soon" },
];

export function mesaSidebarItems(
	mesaId: string,
	role?: "master" | "player",
): readonly SidebarItem[] {
	const params = { mesaId };
	const base: SidebarItem[] = [
		home,
		{
			label: "Detalhes",
			icon: ScrollText,
			type: "release",
			link: { to: "/mesas/$mesaId", params },
		},
	];
	if (!role) return base;
	base.push({
		label: role === "master" ? "Painel do Mestre" : "Painel do Jogador",
		mobileLabel: "Painel",
		icon: SlidersHorizontal,
		type: "release",
		link: { to: "/mesas/$mesaId/painel", params },
	});
	if (role === "player")
		return [
			...base,
			{
				label: "Ficha",
				icon: FileUser,
				type: "release",
				link: { to: "/mesas/$mesaId/ficha", params },
			},
			board,
		];
	return [
		...base,
		{
			label: "Desafios",
			icon: ShieldAlert,
			type: "release",
			link: { to: "/mesas/$mesaId/desafios", params },
		},
		{
			label: "Itens",
			icon: Backpack,
			type: "release",
			link: { to: "/mesas/$mesaId/itens", params },
		},
		board,
	];
}
