import { PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { type ReactNode, useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { AppHeaderActions } from "./app-header-actions";
import { SidebarAccount, type SidebarAccountProps } from "./sidebar-account";
import { SidebarNavigation } from "./sidebar-navigation";

export function AppShell({
	title,
	account,
	children,
}: {
	title: string;
	account: SidebarAccountProps;
	children?: ReactNode;
}) {
	const [sidebarExpanded, setSidebarExpanded] = useState(true);
	const reduceMotion = useReducedMotion();
	const sidebarContentId = useId();
	const pageTitleId = useId();
	const SidebarIcon = sidebarExpanded ? PanelLeftClose : PanelLeftOpen;
	const sidebarAction = sidebarExpanded
		? "Recolher barra lateral"
		: "Expandir barra lateral";

	return (
		<div className="flex min-h-svh gap-4 bg-app-background p-4 lg:pl-0">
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
				<SidebarNavigation id={sidebarContentId} expanded={sidebarExpanded} />
				<SidebarAccount
					{...account}
					expanded={sidebarExpanded}
					animate={!reduceMotion}
				/>
			</motion.aside>
			<div className="flex min-w-0 flex-1 flex-col gap-3 lg:mb-4">
				<header className="flex min-h-14 flex-wrap items-center justify-between gap-x-4 gap-y-2 px-2">
					<h1 id={pageTitleId} className="text-sm font-semibold">
						{title}
					</h1>
					<AppHeaderActions />
				</header>
				<main
					aria-labelledby={pageTitleId}
					className="flex-1 rounded-2xl border border-border bg-app-surface shadow-sm"
				>
					{children}
				</main>
			</div>
		</div>
	);
}
