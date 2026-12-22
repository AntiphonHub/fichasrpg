import type { User } from "firebase/auth";
import { AuthApiError, apiUrl } from "@/features/auth/auth-api";
import type { MesaSheet, SheetSection } from "./schemas/mesa-sheet.schema";
import type { CreateMesaInput } from "./schemas/mesas.schema";

export type MesaRole = "master" | "player";
export type MesaSchedule = {
	startDate: string;
	time: string;
	timeZone: string;
	recurrence: "once" | "weekly";
};
export type MesaPreview = {
	id: string;
	name: string;
	description: string;
	visibility: "public" | "private";
	systemName: string;
	schedule: MesaSchedule | null;
	coverImageUrl: string | null;
	adultsOnly: boolean;
	usesAi: boolean;
	contentWarning: string | null;
};
export type MesaSummary = MesaPreview & {
	role: MesaRole;
	recruitmentOpen: boolean;
};
export type MesaPage = { mesas: MesaSummary[]; nextCursor: string | null };
export type MesaDetails = Omit<MesaSummary, "role" | "systemName"> & {
	masterUid: string;
	master?: MesaPlayer;
	system: { name: string; revision: number; sections: SheetSection[] };
};
export type MesaPlayer = {
	uid: string;
	username: string | null;
	displayName: string | null;
};
export type MesaInvite = { uid: string; username: string; createdAt: string };
export type MesaReceivedInvite = {
	mesa: MesaPreview;
	invite: MesaInvite & {
		status: "pending" | "accepted" | "declined" | "cancelled" | "superseded";
	};
};
export type MesaJoinRequest = {
	uid: string;
	username: string | null;
	source: "public" | "link";
	createdAt: string;
};
export type MesaRows<T> = { items: T[]; nextCursor: string | null };
export type MesaInviteLink = { url: string | null };
export type Preset = {
	id: string;
	name: string;
	description: string;
	coverImageUrl: string | null;
};
export type MesaApiUser = Pick<User, "uid" | "getIdToken">;

async function request(user: MesaApiUser, path: string, init?: RequestInit) {
	const headers = new Headers(init?.headers);
	headers.set("Authorization", `Bearer ${await user.getIdToken()}`);
	const response = await fetch(`${apiUrl}${path}`, {
		...init,
		headers,
		cache: "no-store",
	});
	if (!response.ok) {
		const error = await response.json().catch(() => null);
		throw new AuthApiError(
			error?.code ?? "REQUEST_FAILED",
			error?.message ?? "Não foi possível concluir a solicitação.",
			error?.fields,
		);
	}
	return response;
}

export function listMesas(
	user: MesaApiUser,
	role: MesaRole,
	cursor: string | null,
	signal?: AbortSignal,
): Promise<MesaPage> {
	const query = new URLSearchParams({ role, limit: "12" });
	if (cursor) query.set("cursor", cursor);
	return request(user, `/mesas?${query}`, { signal }).then((response) =>
		response.json(),
	);
}

export async function listPresets(
	user: MesaApiUser,
	signal?: AbortSignal,
): Promise<Preset[]> {
	const result = await request(user, "/sistemas?scope=presets", { signal });
	return (await result.json()).sistemas;
}

export async function createMesa(
	user: MesaApiUser,
	input: CreateMesaInput,
): Promise<{ id: string }> {
	const {
		coverImage,
		preset,
		systemName,
		startDate,
		time,
		timeZone,
		recurrence,
		visibility,
		recruitmentOpen,
		...details
	} = input;
	const payload = {
		...details,
		visibility,
		contentWarning: details.contentWarning || null,
		recruitmentOpen: visibility === "public" && recruitmentOpen,
		schedule:
			visibility === "public"
				? { startDate, time, timeZone, recurrence }
				: null,
		...(preset === "custom"
			? { system: { name: systemName, sections: [] } }
			: { presetId: preset }),
	};
	if (!coverImage) {
		return request(user, "/mesas", {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify(payload),
		}).then((response) => response.json());
	}
	const body = new FormData();
	body.set("mesa", JSON.stringify(payload));
	body.set("coverImage", coverImage);
	return request(user, "/mesas", { method: "POST", body }).then((response) =>
		response.json(),
	);
}

function mesaPath(id: string) {
	return `/mesas/${encodeURIComponent(id)}`;
}

export async function getMesa(
	user: MesaApiUser,
	id: string,
	signal: AbortSignal,
): Promise<MesaDetails> {
	return (await request(user, mesaPath(id), { signal })).json();
}

type MesaCollection = {
	jogadores: MesaPlayer;
	convites: MesaInvite;
	solicitacoes: MesaJoinRequest;
};
export async function listMesaRows<K extends keyof MesaCollection>(
	user: MesaApiUser,
	id: string,
	kind: K,
	cursor: string | null,
	signal: AbortSignal,
): Promise<MesaRows<MesaCollection[K]>> {
	const query = new URLSearchParams({ limit: "10" });
	if (cursor) query.set("cursor", cursor);
	const response = await request(user, `${mesaPath(id)}/${kind}?${query}`, {
		signal,
	});
	const page: Record<K, MesaCollection[K][]> & { nextCursor: string | null } =
		await response.json();
	return { items: page[kind], nextCursor: page.nextCursor };
}

function writeMesa(
	user: MesaApiUser,
	path: string,
	method: "POST" | "PUT" | "PATCH" | "DELETE",
	data?: object,
) {
	return request(user, path, {
		method,
		...(data && {
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify(data),
		}),
	});
}

export function sendMesaInvite(
	user: MesaApiUser,
	id: string,
	username: string,
) {
	return writeMesa(user, `${mesaPath(id)}/convites`, "POST", { username });
}

export function cancelMesaInvite(user: MesaApiUser, id: string, uid: string) {
	return writeMesa(
		user,
		`${mesaPath(id)}/convites/${encodeURIComponent(uid)}`,
		"DELETE",
	);
}

export function decideMesaRequest(
	user: MesaApiUser,
	id: string,
	uid: string,
	decision: "approve" | "reject",
) {
	return writeMesa(
		user,
		`${mesaPath(id)}/solicitacoes/${encodeURIComponent(uid)}`,
		"PATCH",
		{ decision },
	);
}

export async function getMesaInviteLink(
	user: MesaApiUser,
	id: string,
	signal: AbortSignal,
): Promise<MesaInviteLink> {
	return (
		await request(user, `${mesaPath(id)}/link-convite`, { signal })
	).json();
}

export async function setMesaInviteLink(
	user: MesaApiUser,
	id: string,
	enabled: boolean,
): Promise<MesaInviteLink> {
	const response = await writeMesa(
		user,
		`${mesaPath(id)}/link-convite`,
		enabled ? "POST" : "DELETE",
	);
	return enabled ? response.json() : { url: null };
}

export function previewInvite(
	user: MesaApiUser,
	code: string,
): Promise<MesaPreview> {
	return request(user, `/mesas/convites/${encodeURIComponent(code)}`).then(
		(response) => response.json(),
	);
}

export function requestInvite(user: MesaApiUser, code: string) {
	return request(
		user,
		`/mesas/convites/${encodeURIComponent(code)}/solicitacoes`,
		{ method: "POST" },
	);
}

export async function getReceivedMesaInvite(
	user: MesaApiUser,
	id: string,
	signal: AbortSignal,
): Promise<MesaReceivedInvite> {
	return (
		await request(user, `${mesaPath(id)}/convites/me`, { signal })
	).json();
}

export async function respondToMesaInvite(
	user: MesaApiUser,
	id: string,
	decision: "accept" | "decline",
): Promise<MesaReceivedInvite["invite"]> {
	return (
		await writeMesa(user, `${mesaPath(id)}/convites/me`, "PATCH", { decision })
	).json();
}

export async function getMesaSheet(
	user: MesaApiUser,
	id: string,
	signal: AbortSignal,
): Promise<MesaSheet> {
	return (
		await request(
			user,
			`${mesaPath(id)}/fichas/${encodeURIComponent(user.uid)}`,
			{ signal },
		)
	).json();
}

export async function saveMesaSheet(
	user: MesaApiUser,
	id: string,
	sheet: MesaSheet,
): Promise<MesaSheet> {
	return (
		await writeMesa(
			user,
			`${mesaPath(id)}/fichas/${encodeURIComponent(user.uid)}`,
			"PUT",
			sheet,
		)
	).json();
}

export async function getCoverImage(
	user: MesaApiUser,
	path: string,
	signal: AbortSignal,
) {
	if (!/^\/(mesas|sistemas)\/[a-zA-Z0-9_-]+\/cover$/.test(path))
		throw new Error("Capa indisponível.");
	return (await request(user, path, { signal })).blob();
}
