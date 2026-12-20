import type { ProfileInput } from "../schemas/auth.schema";

export type Profile = Omit<ProfileInput, "pronouns"> & {
	uid: string;
	pronouns: Exclude<ProfileInput["pronouns"], ""> | null;
};

export type Session = {
	identity: {
		uid: string;
		email: string;
		emailVerified: boolean;
		provider: "password" | "google.com";
		suggestedDisplayName: string | null;
	};
	onboardingRequired: boolean;
	profile: Profile | null;
};
