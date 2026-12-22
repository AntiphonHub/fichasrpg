import { AnimateIcon } from "@animate-ui/react/icons";
import { Link } from "@tanstack/react-router";
import { useReducedMotion } from "motion/react";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { type SidebarItem, sidebarItemStatuses } from "../sidebar-items";

const tabClassName =
	"relative flex min-h-15 w-full min-w-0 flex-col items-center justify-center gap-1.5 rounded-full pt-1 outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring";

function BottomTab({ item, compact }: { item: SidebarItem; compact: boolean }) {
	const [activation, setActivation] = useState(0);
	const reduceMotion = useReducedMotion();
	const status =
		item.type === "release" ? undefined : sidebarItemStatuses[item.type];
	const label = status ? `${item.label} · ${status.label}` : item.label;
	const content = (
		<>
			<AnimateIcon
				key={activation}
				animate={activation > 0 && !reduceMotion}
				initialOnAnimateEnd
				className="grid size-6 place-items-center [&_svg]:size-5"
			>
				<item.icon aria-hidden />
			</AnimateIcon>
			<span className="text-[0.6875rem] leading-none font-medium">
				{item.mobileLabel ?? item.label}
			</span>
			{status && (
				<span
					aria-hidden="true"
					className={cn(
						"pointer-events-none absolute left-1/2 whitespace-nowrap rounded-sm px-1 py-0.5 text-[0.5rem] leading-none font-bold",
						compact ? "top-0.5 -translate-x-1/2" : "top-1 rotate-10",
						status.className,
					)}
				>
					{status.label}
				</span>
			)}
		</>
	);

	if (item.type === "soon") {
		return (
			<button
				type="button"
				disabled
				aria-label={label}
				className={cn(tabClassName, "text-muted-foreground")}
			>
				{content}
			</button>
		);
	}

	return (
		<Link
			{...item.link}
			activeOptions={{ exact: true, includeSearch: false }}
			aria-label={label}
			className={cn(
				tabClassName,
				"text-muted-foreground active:bg-accent data-[status=active]:bg-accent data-[status=active]:text-foreground",
			)}
			onClick={() => {
				if (!reduceMotion) setActivation((value) => value + 1);
			}}
		>
			{content}
		</Link>
	);
}

export function BottomNavigation({ items }: { items: readonly SidebarItem[] }) {
	return (
		<nav
			aria-label="Navegação principal"
			className="app-bottom-navigation fixed z-20 mx-auto max-w-lg rounded-full border border-border bg-app-surface p-1.5 shadow-lg lg:hidden"
		>
			<ul className="grid auto-cols-fr grid-flow-col items-center">
				{items.map((item) => (
					<li key={item.label} className="min-w-0">
						<BottomTab item={item} compact={items.length > 4} />
					</li>
				))}
			</ul>
		</nav>
	);
}
