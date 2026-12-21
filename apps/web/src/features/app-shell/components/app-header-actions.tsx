import { AnimateIcon } from "@animate-ui/react/icons";
import { motion, useReducedMotion } from "motion/react";
import { useEffect, useId, useState } from "react";
import { Bell } from "@/components/animate-ui/icons/bell";
import { Moon } from "@/components/animate-ui/icons/moon";
import { Sun } from "@/components/animate-ui/icons/sun";
import { Button } from "@/components/ui/button";

const darkThemeQuery = "(prefers-color-scheme: dark)";
const buttonClassName =
	"size-11 rounded-xl px-0 hover:bg-transparent [&_svg]:size-5";
const MotionButton = motion.create(Button);
const pressSpring = { type: "spring", stiffness: 500, damping: 24 } as const;

function getTheme() {
	const saved = document.documentElement.dataset.theme;
	if (saved === "light" || saved === "dark") return saved;
	return window.matchMedia(darkThemeQuery).matches ? "dark" : "light";
}

export function AppHeaderActions() {
	const [theme, setTheme] = useState(getTheme);
	const reduceMotion = useReducedMotion();
	const pressedScale = reduceMotion ? undefined : { scale: 0.92 };
	const notificationsId = useId();
	const notificationsTitleId = useId();
	const ThemeIcon = theme === "dark" ? Sun : Moon;
	const themeAction =
		theme === "dark" ? "Ativar tema claro" : "Ativar tema escuro";

	useEffect(() => {
		const preference = window.matchMedia(darkThemeQuery);
		const syncTheme = () => setTheme(getTheme());
		preference.addEventListener("change", syncTheme);
		return () => preference.removeEventListener("change", syncTheme);
	}, []);

	function toggleTheme() {
		const nextTheme = theme === "dark" ? "light" : "dark";
		document.documentElement.dataset.theme = nextTheme;
		setTheme(nextTheme);

		try {
			localStorage.setItem("fichasrpg-theme", nextTheme);
		} catch {
			// The selected theme still applies to the current page.
		}
	}

	return (
		<div className="flex items-center gap-1">
			<AnimateIcon animateOnHover={!reduceMotion} asChild>
				<MotionButton
					type="button"
					variant="ghost"
					className={buttonClassName}
					whileTap={pressedScale}
					transition={pressSpring}
					aria-label={themeAction}
					title={themeAction}
					onClick={toggleTheme}
				>
					<ThemeIcon aria-hidden="true" />
				</MotionButton>
			</AnimateIcon>
			<AnimateIcon animateOnHover={!reduceMotion} asChild>
				<MotionButton
					type="button"
					variant="ghost"
					className={buttonClassName}
					whileTap={pressedScale}
					transition={pressSpring}
					aria-label="Notificações"
					title="Notificações"
					popoverTarget={notificationsId}
				>
					<Bell aria-hidden="true" />
				</MotionButton>
			</AnimateIcon>
			<section
				id={notificationsId}
				popover="auto"
				aria-labelledby={notificationsTitleId}
				className="fixed inset-auto top-20 right-6 m-0 w-64 max-w-[calc(100vw-3rem)] rounded-xl border border-border bg-app-surface p-4 text-foreground shadow-lg"
			>
				<h2 id={notificationsTitleId} className="text-sm font-semibold">
					Notificações
				</h2>
				<p className="mt-1 text-sm text-muted-foreground">
					Nenhuma notificação por enquanto.
				</p>
			</section>
		</div>
	);
}
