import { motion } from "motion/react";
import { useState } from "react";
import { LogOut } from "@/components/animate-ui/icons/log-out";
import { Button } from "@/components/ui/button";
import { AuthErrorMessage } from "@/features/auth/components/auth-actions";
import type { Profile } from "@/features/auth/types/auth";
import { cn } from "@/lib/utils";

const MotionButton = motion.create(Button);

const avatarColors = [
	"bg-[#245949]",
	"bg-[#304f83]",
	"bg-[#654078]",
	"bg-[#85424d]",
	"bg-[#795023]",
	"bg-[#326069]",
];

export type SidebarAccountProps = {
	profile: Pick<Profile, "uid" | "displayName" | "username">;
	photoUrl: string | null;
	onSignOut: () => void;
	signingOut: boolean;
	signOutError: unknown;
};

export function SidebarAccount({
	profile,
	photoUrl,
	onSignOut,
	signingOut,
	signOutError,
	expanded,
	animate,
}: SidebarAccountProps & { expanded: boolean; animate: boolean }) {
	const [failedPhoto, setFailedPhoto] = useState<string | null>(null);
	const { uid, displayName, username } = profile;
	const initials = (
		displayName.normalize().match(/\p{L}/gu) ?? Array.from(username)
	)
		.slice(0, 2)
		.join("")
		.toLocaleUpperCase("pt-BR");
	const colorIndex = Array.from(uid).reduce(
		(index, character) =>
			(index * 31 + character.charCodeAt(0)) % avatarColors.length,
		0,
	);

	return (
		<div className="relative mt-auto w-full border-t border-border pt-2">
			<div
				className={cn(
					"flex min-w-0 items-center gap-2",
					expanded ? "px-1" : "w-11 flex-col",
				)}
			>
				<div
					className={cn(
						"grid size-9 shrink-0 place-items-center overflow-hidden rounded-full text-xs font-semibold text-white",
						avatarColors[colorIndex],
					)}
					aria-hidden="true"
					title={expanded ? undefined : `${displayName} (@${username})`}
				>
					{photoUrl && photoUrl !== failedPhoto ? (
						<img
							src={photoUrl}
							alt=""
							referrerPolicy="no-referrer"
							className="size-full object-cover"
							onError={() => setFailedPhoto(photoUrl)}
						/>
					) : (
						<span aria-hidden="true">{initials}</span>
					)}
				</div>
				{expanded ? (
					<div
						className="min-w-0 flex-1"
						title={`${displayName} (@${username})`}
					>
						<p className="truncate text-sm font-semibold">{displayName}</p>
						<p className="truncate text-xs text-muted-foreground">
							@{username}
						</p>
					</div>
				) : (
					<span className="sr-only">
						{displayName} (@{username})
					</span>
				)}
				<MotionButton
					type="button"
					variant="ghost"
					className="size-11 shrink-0 rounded-xl px-0 text-destructive hover:bg-transparent [&_svg]:size-5"
					whileTap={animate ? { scale: 0.92 } : undefined}
					transition={{ type: "spring", stiffness: 500, damping: 24 }}
					aria-label="Sair da conta"
					title="Sair da conta"
					aria-busy={signingOut}
					disabled={signingOut}
					onClick={onSignOut}
				>
					<LogOut aria-hidden="true" animateOnHover={animate} />
				</MotionButton>
			</div>
			{Boolean(signOutError) && (
				<div
					className={
						expanded
							? "px-1 pt-2"
							: "absolute bottom-0 left-full z-10 ml-3 w-56 rounded-lg border border-border bg-app-surface p-3 shadow-sm"
					}
				>
					<AuthErrorMessage error={signOutError} />
				</div>
			)}
		</div>
	);
}
