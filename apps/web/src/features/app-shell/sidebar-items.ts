import type { LinkProps } from "@tanstack/react-router";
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
			icon: ComponentType<SidebarIconProps & { ref: Ref<ChessPawnIconHandle> }>;
			animation: "imperative";
	  };

export type SidebarItem = {
	label: string;
} & SidebarIcon &
	(
		| { type: "release" | "beta"; to: NonNullable<LinkProps["to"]> }
		| { type: "soon"; to?: never }
	);

export const sidebarItems: readonly SidebarItem[] = [
	{ label: "Início", icon: House, type: "release", to: "/" },
	{ label: "Mesas", icon: TableDice, type: "beta", to: "/mesas" },
	{
		label: "Tabuleiro",
		icon: ChessPawnIcon,
		animation: "imperative",
		type: "soon",
	},
	{ label: "Marketplace", icon: ShoppingBag, type: "soon" },
];
