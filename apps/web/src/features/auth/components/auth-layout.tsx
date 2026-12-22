import { Dices } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import type { ReactNode } from "react";

export function AuthLayout({
	title,
	description,
	children,
}: {
	title: string;
	description?: string;
	children: ReactNode;
}) {
	const reduceMotion = useReducedMotion();
	return (
		<div className="app-safe-area grid min-h-svh bg-background lg:grid-cols-2">
			<a
				href="#auth-content"
				className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:rounded-md focus:bg-background focus:p-3 focus:ring-2 focus:ring-ring"
			>
				Pular para o conteúdo
			</a>
			<div aria-hidden="true" className="hidden p-5 lg:block">
				{/* Espaço reservado para as futuras fanarts da comunidade. */}
				<div className="sticky top-5 h-[calc(100svh-2.5rem)] rounded-2xl bg-art-placeholder" />
			</div>
			<main
				id="auth-content"
				tabIndex={-1}
				className="flex min-w-0 items-center justify-center px-6 py-8 outline-none sm:px-12 lg:py-5"
				aria-labelledby="auth-title"
			>
				<motion.div
					initial={reduceMotion ? false : { opacity: 0, y: 10 }}
					animate={{ opacity: 1, y: 0 }}
					transition={{ duration: reduceMotion ? 0 : 0.28, ease: "easeOut" }}
					className="w-full max-w-[400px]"
				>
					<header className="mb-5">
						<div className="mb-4 flex items-center gap-2 text-sm font-semibold tracking-tight">
							<Dices aria-hidden="true" className="size-5" /> Fichas RPG
						</div>
						<h1
							id="auth-title"
							className="text-[2rem] leading-tight font-semibold tracking-[-0.035em]"
						>
							{title}
						</h1>
						{description && (
							<p className="mt-2 text-sm leading-relaxed text-muted-foreground">
								{description}
							</p>
						)}
					</header>
					{children}
				</motion.div>
			</main>
		</div>
	);
}
