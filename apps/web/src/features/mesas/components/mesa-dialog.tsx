import { X } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { type ReactNode, useEffect, useId, useRef } from "react";
import { Button } from "@/components/ui/button";

export function MesaDialog({
	title,
	onClose,
	busy,
	children,
}: {
	title: string;
	onClose: () => void;
	busy: boolean;
	children: ReactNode;
}) {
	const dialog = useRef<HTMLDialogElement>(null);
	const heading = useId();
	const reducedMotion = useReducedMotion();
	useEffect(() => {
		const element = dialog.current;
		element?.showModal();
		return () => {
			element?.close();
		};
	}, []);
	return (
		<dialog
			ref={dialog}
			aria-labelledby={heading}
			onCancel={(event) => {
				event.preventDefault();
				if (!busy) onClose();
			}}
			className="fixed inset-0 m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-xl overflow-y-auto rounded-3xl border border-border bg-app-surface p-0 text-foreground shadow-2xl backdrop:bg-black/50"
		>
			<motion.div
				initial={reducedMotion ? false : { opacity: 0, y: 8 }}
				animate={{ opacity: 1, y: 0 }}
				transition={{ duration: 0.18 }}
				className="grid gap-5 p-5 sm:p-7"
			>
				<header className="flex items-center justify-between gap-3">
					<h2 id={heading} className="text-xl font-semibold tracking-tight">
						{title}
					</h2>
					<Button
						type="button"
						variant="ghost"
						className="size-10 shrink-0 p-0"
						aria-label="Fechar"
						disabled={busy}
						onClick={onClose}
					>
						<X aria-hidden="true" />
					</Button>
				</header>
				{children}
			</motion.div>
		</dialog>
	);
}
