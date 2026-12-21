import { AnimateIcon } from "@animate-ui/react/icons";
import { Link } from "@tanstack/react-router";
import { useReducedMotion } from "motion/react";
import { type PointerEvent, useRef } from "react";
import {
	Tooltip,
	TooltipContent,
	TooltipTrigger,
} from "@/components/animate-ui/components/radix/tooltip";
import type { ChessPawnIconHandle } from "@/components/ui/chess-pawn";
import { cn } from "@/lib/utils";
import { type SidebarItem, sidebarItems } from "../sidebar-items";

const statusLabels = {
	soon: {
		label: "Em breve",
		className: "bg-sidebar-soon-background text-sidebar-soon",
	},
	beta: {
		label: "Beta",
		className: "bg-sidebar-beta-background text-sidebar-beta",
	},
};

function SidebarLink({
	item,
	expanded,
	animate,
}: {
	item: SidebarItem;
	expanded: boolean;
	animate: boolean;
}) {
	const iconRef = useRef<ChessPawnIconHandle>(null);
	const iconHover =
		item.animation === "imperative" && animate
			? {
					onPointerEnter: (event: PointerEvent<HTMLElement>) => {
						if (event.pointerType !== "touch")
							iconRef.current?.startAnimation();
					},
					onPointerLeave: () => iconRef.current?.stopAnimation(),
				}
			: undefined;
	const status = item.type === "release" ? undefined : statusLabels[item.type];
	const label = status ? `${item.label} · ${status.label}` : item.label;
	const className = cn(
		"flex h-11 w-full items-center gap-2 overflow-hidden whitespace-nowrap rounded-xl px-3 text-left text-sm font-medium outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring [&_svg]:size-5 [&_svg]:shrink-0",
		item.type === "soon"
			? "cursor-default text-muted-foreground"
			: "text-foreground hover:bg-accent data-[status=active]:bg-accent data-[status=active]:font-semibold",
	);
	const content = (
		<>
			{item.animation === "imperative" ? (
				<item.icon aria-hidden ref={iconRef} />
			) : (
				<item.icon aria-hidden />
			)}
			{expanded && (
				<>
					<span className="truncate">{item.label}</span>
					{status && (
						<span
							className={cn(
								"ml-auto shrink-0 rounded-md px-1.5 py-0.5 text-xs",
								status.className,
							)}
						>
							{status.label}
						</span>
					)}
				</>
			)}
		</>
	);
	const link =
		item.type === "soon" ? (
			<button
				type="button"
				aria-disabled="true"
				aria-label={label}
				className={className}
				{...iconHover}
			>
				{content}
			</button>
		) : (
			<Link
				to={item.to}
				activeOptions={{ exact: item.to === "/", includeSearch: false }}
				aria-label={label}
				className={className}
				{...iconHover}
			>
				{content}
			</Link>
		);

	const animatedLink =
		item.animation === "imperative" ? (
			link
		) : (
			<AnimateIcon animateOnHover={animate} asChild>
				{link}
			</AnimateIcon>
		);

	if (expanded) return animatedLink;
	return (
		<Tooltip delayDuration={180}>
			<TooltipTrigger asChild>{animatedLink}</TooltipTrigger>
			<TooltipContent
				side="right"
				sideOffset={12}
				transition={animate ? undefined : { duration: 0 }}
			>
				{label}
			</TooltipContent>
		</Tooltip>
	);
}

export function SidebarNavigation({
	id,
	expanded,
}: {
	id: string;
	expanded: boolean;
}) {
	const reduceMotion = useReducedMotion();
	return (
		<nav id={id} aria-label="Navegação principal" className="mt-3 w-full">
			<ul className="space-y-1">
				{sidebarItems.map((item) => (
					<li key={item.label}>
						<SidebarLink
							item={item}
							expanded={expanded}
							animate={!reduceMotion}
						/>
					</li>
				))}
			</ul>
		</nav>
	);
}
