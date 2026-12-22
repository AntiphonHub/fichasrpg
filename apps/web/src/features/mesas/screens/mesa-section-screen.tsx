import { motion, useReducedMotion } from "motion/react";
import { BackToMesas, mesaPageClass } from "../components/mesa-page";

export function MesaSectionScreen({
	title,
	empty,
}: {
	title: string;
	empty: string;
}) {
	const reducedMotion = useReducedMotion();
	return (
		<motion.section
			aria-labelledby="mesa-section-title"
			initial={reducedMotion ? false : { opacity: 0, y: 8 }}
			animate={{ opacity: 1, y: 0 }}
			transition={{ duration: 0.2 }}
			className={mesaPageClass}
		>
			<BackToMesas />
			<h2
				id="mesa-section-title"
				className="text-2xl font-semibold tracking-tight sm:text-3xl"
			>
				{title}
			</h2>
			<p className="border-t border-border pt-5 text-sm text-muted-foreground">
				{empty}
			</p>
		</motion.section>
	);
}
