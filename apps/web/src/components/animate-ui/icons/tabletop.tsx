import { IconWrapper, useAnimateIconContext } from "@animate-ui/react/icons";
import { motion, type Variants } from "motion/react";

const diceVariants: Variants = {
	initial: { rotate: 0, x: 0, y: 0 },
	animate: {
		rotate: [0, 360],
		x: [0, 2, 3.5, 3, 2, 1, 0, 0],
		y: [0, -5.5, 0, -3, 0, -1.4, 0, 0],
		transition: {
			duration: 1.12,
			times: [0, 0.19, 0.39, 0.53, 0.66, 0.76, 0.87, 1],
			ease: [
				"easeOut",
				"easeIn",
				"easeOut",
				"easeIn",
				"easeOut",
				"easeIn",
				"linear",
			],
			rotate: { duration: 1.03, ease: [0.25, 0.4, 0.55, 1] },
		},
	},
};

const diceTrailVariants: Variants = {
	initial: { opacity: 0, x: -2 },
	animate: {
		opacity: [0, 0.8, 0.6, 0],
		x: [-2, 0, 2, 4],
		transition: { duration: 0.52, times: [0, 0.2, 0.54, 1], ease: "easeOut" },
	},
};

function DiceIcon() {
	const { controls } = useAnimateIconContext();
	return (
		<svg
			xmlns="http://www.w3.org/2000/svg"
			width="24"
			height="24"
			viewBox="0 0 32 32"
			overflow="visible"
			aria-hidden="true"
		>
			<motion.path
				d="M2 10h5M0 16h6m-3 6h4"
				fill="none"
				stroke="currentColor"
				strokeWidth="1.5"
				strokeLinecap="round"
				initial="initial"
				animate={controls}
				variants={diceTrailVariants}
			/>
			<motion.path
				d="m16 3.719l-.625.5l-8.25 6.406l-.25.219l-.094.312l-2.75 10.094l-.218.781L16 28.125l12.188-6.094l-.22-.781l-2.75-10.094l-.093-.312l-.25-.219l-8.25-6.406zm-1 3.344V10h-3.781zm2 0L20.781 10H17zM9.062 12H14l-3.594 4.781zM18 12h4.938l-1.344 4.781zm-2 .688L20 18h-8zM7.812 15l1 3.5l-2.25 1.125zm16.375 0l1.25 4.625l-2.25-1.125zM12 20h8l-4 5.313zm-2.313.281l2.938 3.907L7.25 21.5zm12.626 0L24.75 21.5l-5.375 2.688z"
				fill="currentColor"
				style={{ transformBox: "fill-box", transformOrigin: "center" }}
				initial="initial"
				animate={controls}
				variants={diceVariants}
			/>
		</svg>
	);
}

export function TableDice() {
	return <IconWrapper icon={DiceIcon} />;
}
