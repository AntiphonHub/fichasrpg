import { useState } from "react";
import type { Profile } from "@/features/auth/types/auth";
import { cn } from "@/lib/utils";

const avatarColors = [
	"bg-[#245949]",
	"bg-[#304f83]",
	"bg-[#654078]",
	"bg-[#85424d]",
	"bg-[#795023]",
	"bg-[#326069]",
];

export function AccountAvatar({
	profile: { uid, displayName, username },
	photoUrl,
	title,
}: {
	profile: Pick<Profile, "uid" | "displayName" | "username">;
	photoUrl: string | null;
	title?: string;
}) {
	const [failedPhoto, setFailedPhoto] = useState<string | null>(null);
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
		<span
			className={cn(
				"grid size-9 shrink-0 place-items-center overflow-hidden rounded-full text-xs font-semibold text-white",
				avatarColors[colorIndex],
			)}
			aria-hidden="true"
			title={title}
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
				initials
			)}
		</span>
	);
}
