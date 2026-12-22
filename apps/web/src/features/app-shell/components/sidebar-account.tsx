import { motion } from "motion/react";
import { LogOut } from "@/components/animate-ui/icons/log-out";
import { Button } from "@/components/ui/button";
import { AuthErrorMessage } from "@/features/auth/components/auth-actions";
import type { Profile } from "@/features/auth/types/auth";
import { cn } from "@/lib/utils";
import { AccountAvatar } from "./account-avatar";

const MotionButton = motion.create(Button);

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
	const { displayName, username } = profile;

	return (
		<div className="relative mt-auto w-full lg:border-t lg:border-border lg:pt-2">
			<div
				className={cn(
					"flex min-w-0 items-center gap-2",
					expanded ? "px-1" : "w-11 flex-col",
				)}
			>
				<AccountAvatar
					profile={profile}
					photoUrl={photoUrl}
					title={expanded ? undefined : `${displayName} (@${username})`}
				/>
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
