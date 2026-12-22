import type { User } from "firebase/auth";
import { AuthApiError, apiUrl } from "@/features/auth/auth-api";

export type NotificationType =
	| "mesa_invite_received"
	| "mesa_invite_accepted"
	| "mesa_invite_declined"
	| "mesa_invite_cancelled"
	| "mesa_join_requested"
	| "mesa_join_approved"
	| "mesa_join_rejected";

export type AppNotification = {
	id: string;
	type: NotificationType;
	actorUsername: string | null;
	mesaId: string;
	mesaName: string;
	createdAt: string;
	readAt: string | null;
};

type NotificationPage = {
	notifications: AppNotification[];
	nextCursor: string | null;
};
export type NotificationUser = Pick<User, "uid" | "getIdToken">;

async function request<T>(
	user: NotificationUser,
	path: string,
	init: RequestInit,
): Promise<T> {
	const response = await fetch(`${apiUrl}/notifications${path}`, {
		...init,
		cache: "no-store",
		headers: { Authorization: `Bearer ${await user.getIdToken()}` },
	});
	if (!response.ok) {
		const error = await response.json().catch(() => null);
		throw new AuthApiError(
			error?.code ?? "REQUEST_FAILED",
			error?.message ?? "Não foi possível carregar as notificações.",
		);
	}
	return response.json();
}

export function listNotifications(
	user: NotificationUser,
	cursor: string | null,
	signal: AbortSignal,
) {
	const params = new URLSearchParams({ limit: "12" });
	if (cursor) params.set("cursor", cursor);
	return request<NotificationPage>(user, `?${params}`, { signal });
}

export function markNotificationRead(user: NotificationUser, id: string) {
	return request<AppNotification>(user, `/${encodeURIComponent(id)}/read`, {
		method: "PATCH",
	});
}
