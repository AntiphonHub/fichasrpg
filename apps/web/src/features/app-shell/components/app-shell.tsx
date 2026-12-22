import { PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { type ReactNode, useId, useState } from "react";
import { Button } from "@/components/ui/button";
import type { SidebarItem } from "../sidebar-items";
import { AccountAvatar } from "./account-avatar";
import { AppHeaderActions } from "./app-header-actions";
import { BottomNavigation } from "./bottom-navigation";
import { SidebarAccount, type SidebarAccountProps } from "./sidebar-account";
import { SidebarNavigation } from "./sidebar-navigation";

export function AppShell({
	title,
	isHome,
	showPageTitle,
	account,
	navigationItems,
	children,
}: {
	title: string;
	isHome: boolean;
	showPageTitle: boolean;
	account: SidebarAccountProps;
	navigationItems: readonly SidebarItem[];
	children?: ReactNode;
}) {
	const [sidebarExpanded, setSidebarExpanded] = useState(true);
	const reduceMotion = useReducedMotion();
	const sidebarContentId = useId();
	const mobileMenuId = useId();
	const SidebarIcon = sidebarExpanded ? PanelLeftClose : PanelLeftOpen;
	const sidebarAction = sidebarExpanded
		? "Recolher barra lateral"
		: "Expandir barra lateral";

	return (
		<div className="app-safe-area flex min-h-svh bg-app-background lg:gap-4 lg:py-4 lg:pr-4">
			<motion.aside
				aria-label="Barra lateral"
				className="app-sidebar relative my-4 hidden shrink-0 flex-col items-start rounded-r-2xl border border-l-0 border-border bg-app-surface p-2 shadow-sm lg:flex"
				initial={false}
				animate={{ width: sidebarExpanded ? 248 : 64 }}
				transition={{
					type: "tween",
					duration: reduceMotion ? 0 : 0.24,
					ease: [0.22, 1, 0.36, 1],
				}}
			>
				<Button
					variant="ghost"
					type="button"
					className="size-11 shrink-0 rounded-xl px-0 [&_svg]:size-5"
					aria-controls={sidebarContentId}
					aria-expanded={sidebarExpanded}
					aria-label={sidebarAction}
					title={sidebarAction}
					onClick={() => setSidebarExpanded((expanded) => !expanded)}
				>
					<SidebarIcon aria-hidden="true" />
				</Button>
				<SidebarNavigation
					id={sidebarContentId}
					expanded={sidebarExpanded}
					items={navigationItems}
				/>
				<SidebarAccount
					{...account}
					expanded={sidebarExpanded}
					animate={!reduceMotion}
				/>
			</motion.aside>
			<div className="flex min-w-0 flex-1 flex-col lg:mb-4 lg:gap-3">
				<header
					className={`flex min-h-16 items-center justify-between gap-2 px-4 lg:min-h-14 lg:px-2 ${showPageTitle ? "" : "lg:justify-end"}`}
				>
					{showPageTitle && (
						<h1 className="hidden text-sm font-semibold lg:block">{title}</h1>
					)}
					<Button
						type="button"
						variant="ghost"
						className="size-11 shrink-0 rounded-full p-0 lg:hidden"
						aria-label="Conta"
						popoverTarget={mobileMenuId}
					>
						<AccountAvatar
							profile={account.profile}
							photoUrl={account.photoUrl}
						/>
					</Button>
					<AppHeaderActions />
					<div
						id={mobileMenuId}
						popover="auto"
						className="app-header-popover app-account-popover rounded-2xl border border-border bg-app-surface p-2 text-foreground shadow-lg lg:hidden"
					>
						<SidebarAccount {...account} expanded animate={!reduceMotion} />
					</div>
				</header>
				<main className="min-w-0 flex-1 pb-24 lg:rounded-2xl lg:border lg:border-border lg:bg-app-surface lg:pb-0 lg:shadow-sm">
					{showPageTitle && (
						<h1 className="wrap-break-word px-5 pt-3 pb-5 text-2xl leading-tight font-semibold lg:hidden">
							{isHome ? `Olá, ${account.profile.displayName}` : title}
						</h1>
					)}
					{children}
				</main>
			</div>
			<BottomNavigation items={navigationItems} />
		</div>
	);
}
