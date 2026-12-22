import { AnimateIcon } from "@animate-ui/react/icons";
import { motion, useReducedMotion } from "motion/react";
import { useEffect, useState } from "react";
import { Moon } from "@/components/animate-ui/icons/moon";
import { Sun } from "@/components/animate-ui/icons/sun";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/features/auth/contexts/auth-context";
import { NotificationsMenu } from "@/features/notifications/components/notifications-menu";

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
	const { user } = useAuth();
	const ThemeIcon = theme === "dark" ? Sun : Moon;
	const themeAction =
		theme === "dark" ? "Ativar tema claro" : "Ativar tema escuro";

	useEffect(() => {
		const preference = window.matchMedia(darkThemeQuery);
		const syncTheme = () => setTheme(getTheme());
		preference.addEventListener("change", syncTheme);
		return () => preference.removeEventListener("change", syncTheme);
	}, []);

	useEffect(() => {
		document
			.querySelector('meta[name="theme-color"]')
			?.setAttribute("content", theme === "dark" ? "#141312" : "#efeeec");
	}, [theme]);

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
			{user && <NotificationsMenu key={user.uid} user={user} />}
		</div>
	);
}
