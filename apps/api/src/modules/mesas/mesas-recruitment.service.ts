import { FieldPath, type DocumentReference, type DocumentSnapshot, type Firestore, type Query, type Transaction } from "firebase-admin/firestore";
import type { NotificationType, NotificationsService } from "../notifications/notifications.service";
import { generateInviteCode } from "./mesa-invite-code";
import { canParticipate, isRecruiting, MesaError, type MesaAccount, type StoredMesa } from "./mesas.service";

type Page = { limit: number; cursor?: string };
type JoinSource = { kind: "public" } | { kind: "link"; token: string };
type JoinRequest = {
  uid: string; username: string | null; source: JoinSource["kind"];
  status: "pending" | "approved" | "rejected" | "superseded"; createdAt: string; decidedAt: string | null;
};
type Invite = {
  uid: string; username: string; status: "pending" | "accepted" | "declined" | "cancelled" | "superseded";
  createdAt: string; decidedAt: string | null;
};

function summary(id: string, mesa: StoredMesa) {
  return {
    id, name: mesa.name, description: mesa.description, systemName: mesa.system.name, schedule: mesa.schedule,
    visibility: mesa.visibility, adultsOnly: mesa.adultsOnly, usesAi: mesa.usesAi, contentWarning: mesa.contentWarning,
    coverImageUrl: mesa.visibility === "public" ? mesa.coverImageUrl ?? null : null,
  };
}

export class MesasRecruitmentService {
  constructor(
    private readonly firestore: Pick<Firestore, "collection" | "runTransaction">,
    private readonly notifications: NotificationsService,
  ) {}

  async discover(account: MesaAccount, page: Page) {
    let query = this.firestore.collection("mesas").where("visibility", "==", "public").where("recruitmentOpen", "==", true);
    if (!canParticipate({ adultsOnly: true }, account.birthDate)) query = query.where("adultsOnly", "==", false);
    const { docs, nextCursor } = await this.page(query, page);
    return { mesas: docs.map((doc) => summary(doc.id, doc.data() as StoredMesa)), nextCursor };
  }

  async invite(account: MesaAccount, id: string, username: string) {
    const mesaRef = this.mesa(id);
    return this.firestore.runTransaction(async (transaction) => {
      const mesa = this.requireMesa(await transaction.get(mesaRef), account.uid);
      const usernameDoc = await transaction.get(this.firestore.collection("usernames").doc(username));
      const uid = usernameDoc.data()?.uid;
      if (typeof uid !== "string") throw new MesaError(404, "ACCOUNT_NOT_FOUND", "Conta não encontrada.");
      this.requireCandidate(mesa, uid);
      const inviteRef = this.entries(id, "invites").doc(uid);
      const [profile, existing, joinRequest] = await Promise.all([
        transaction.get(this.firestore.collection("users").doc(uid)), transaction.get(inviteRef),
        transaction.get(this.entries(id, "joinRequests").doc(uid)),
      ]);
      if (!profile.exists) throw new MesaError(404, "ACCOUNT_NOT_FOUND", "Conta não encontrada.");
      this.requireEligibility(mesa, profile.data()?.birthDate);
      if (joinRequest.data()?.status === "pending") {
        throw new MesaError(409, "JOIN_REQUEST_PENDING", "Essa pessoa já pediu para entrar. Responda na lista de pedidos de entrada.");
      }
      const previous = existing.data() as Invite | undefined;
      if (previous?.status === "pending") return { created: false, invite: previous };
      const invite: Invite = { uid, username, status: "pending", createdAt: new Date().toISOString(), decidedAt: null };
      transaction.set(inviteRef, invite);
      this.notify(transaction, account, uid, "mesa_invite_received", id, mesa);
      return { created: true, invite };
    });
  }

  async respondToInvite(account: MesaAccount, id: string, decision: "accept" | "decline") {
    const mesaRef = this.mesa(id);
    const inviteRef = this.entries(id, "invites").doc(account.uid);
    return this.firestore.runTransaction(async (transaction) => {
      const [mesaDoc, inviteDoc] = await Promise.all([transaction.get(mesaRef), transaction.get(inviteRef)]);
      const mesa = this.requireMesa(mesaDoc);
      const invite = inviteDoc.data() as Invite | undefined;
      if (!invite) throw new MesaError(404, "INVITE_NOT_FOUND", "Convite não encontrado.");
      const status = decision === "accept" ? "accepted" : "declined";
      if (invite.status === status) return invite;
      if (invite.status !== "pending") throw new MesaError(409, "INVITE_CLOSED", "O convite já foi encerrado.");
      const decidedAt = new Date().toISOString();
      if (status === "accepted") {
        this.requireEligibility(mesa, account.birthDate);
        await this.supersedePending(transaction, this.entries(id, "joinRequests").doc(account.uid), decidedAt);
        this.admit(transaction, mesaRef, mesa, account.uid);
      }
      const updated: Invite = { ...invite, status, decidedAt };
      transaction.set(inviteRef, updated);
      this.notify(transaction, account, mesa.masterUid, status === "accepted" ? "mesa_invite_accepted" : "mesa_invite_declined", id, mesa);
      return updated;
    });
  }

  async cancelInvite(account: MesaAccount, id: string, uid: string) {
    const inviteRef = this.entries(id, "invites").doc(uid);
    return this.firestore.runTransaction(async (transaction) => {
      const [mesaDoc, inviteDoc] = await Promise.all([transaction.get(this.mesa(id)), transaction.get(inviteRef)]);
      const mesa = this.requireMesa(mesaDoc, account.uid);
      const invite = inviteDoc.data() as Invite | undefined;
      if (!invite) throw new MesaError(404, "INVITE_NOT_FOUND", "Convite não encontrado.");
      if (invite.status === "cancelled") return;
      if (invite.status !== "pending") throw new MesaError(409, "INVITE_CLOSED", "O convite já foi encerrado.");
      transaction.update(inviteRef, { status: "cancelled", decidedAt: new Date().toISOString() });
      this.notify(transaction, account, uid, "mesa_invite_cancelled", id, mesa);
    });
  }

  async listInvites(account: MesaAccount, id: string, page: Page) {
    this.requireMesa(await this.mesa(id).get(), account.uid);
    const { docs, nextCursor } = await this.page(this.entries(id, "invites").where("status", "==", "pending"), page);
    return { convites: docs.map((doc) => doc.data() as Invite), nextCursor };
  }

  async getInvite(account: MesaAccount, id: string) {
    const [mesaDoc, inviteDoc] = await Promise.all([this.mesa(id).get(), this.entries(id, "invites").doc(account.uid).get()]);
    const mesa = this.requireMesa(mesaDoc);
    const invite = inviteDoc.data() as Invite | undefined;
    if (!invite || invite.status === "cancelled") throw new MesaError(404, "INVITE_NOT_FOUND", "Convite não encontrado.");
    this.requireEligibility(mesa, account.birthDate);
    return { invite, mesa: summary(id, mesa) };
  }

  async listRequests(account: MesaAccount, id: string, page: Page) {
    this.requireMesa(await this.mesa(id).get(), account.uid);
    const { docs, nextCursor } = await this.page(this.entries(id, "joinRequests").where("status", "==", "pending"), page);
    return { solicitacoes: docs.map((doc) => doc.data() as JoinRequest), nextCursor };
  }

  async requestToJoin(account: MesaAccount, id: string, source: JoinSource) {
    const requestRef = this.entries(id, "joinRequests").doc(account.uid);
    return this.firestore.runTransaction(async (transaction) => {
      const mesa = this.requireMesa(await transaction.get(this.mesa(id)));
      const available = source.kind === "public" ? isRecruiting(mesa) : mesa.visibility === "private" && mesa.inviteToken === source.token;
      if (!available || !canParticipate(mesa, account.birthDate)) {
        throw new MesaError(404, "RECRUITMENT_NOT_FOUND", "Entrada na mesa indisponível.");
      }
      this.requireCandidate(mesa, account.uid);
      const [requestDoc, inviteDoc] = await Promise.all([
        transaction.get(requestRef),
        transaction.get(this.entries(id, "invites").doc(account.uid)),
      ]);
      const previous = requestDoc.data() as JoinRequest | undefined;
      if (previous?.status === "pending") return { created: false, request: previous };
      if (inviteDoc.data()?.status === "pending") {
        throw new MesaError(409, "INVITE_PENDING", "Você já tem um convite para esta mesa. Abra o sino de notificações para responder.");
      }
      if (previous) throw new MesaError(409, "REQUEST_CLOSED", "A solicitação já foi decidida.");
      const request: JoinRequest = {
        uid: account.uid, username: account.username ?? null, source: source.kind,
        status: "pending", createdAt: new Date().toISOString(), decidedAt: null,
      };
      transaction.create(requestRef, request);
      this.notify(transaction, account, mesa.masterUid, "mesa_join_requested", id, mesa);
      return { created: true, request };
    });
  }

  async decideRequest(account: MesaAccount, id: string, uid: string, decision: "approve" | "reject") {
    const mesaRef = this.mesa(id);
    const requestRef = this.entries(id, "joinRequests").doc(uid);
    return this.firestore.runTransaction(async (transaction) => {
      const [mesaDoc, requestDoc] = await Promise.all([transaction.get(mesaRef), transaction.get(requestRef)]);
      const mesa = this.requireMesa(mesaDoc, account.uid);
      const request = requestDoc.data() as JoinRequest | undefined;
      if (!request) throw new MesaError(404, "REQUEST_NOT_FOUND", "Solicitação não encontrada.");
      const status = decision === "approve" ? "approved" : "rejected";
      if (status === request.status) return request;
      if (request.status !== "pending") throw new MesaError(409, "REQUEST_CLOSED", "A solicitação já foi decidida.");
      const decidedAt = new Date().toISOString();
      if (status === "approved") {
        const profile = await transaction.get(this.firestore.collection("users").doc(uid));
        if (!profile.exists) throw new MesaError(404, "ACCOUNT_NOT_FOUND", "Conta não encontrada.");
        this.requireEligibility(mesa, profile.data()?.birthDate);
        await this.supersedePending(transaction, this.entries(id, "invites").doc(uid), decidedAt);
        this.admit(transaction, mesaRef, mesa, uid);
      }
      const updated: JoinRequest = { ...request, status, decidedAt };
      transaction.set(requestRef, updated);
      this.notify(transaction, account, uid, status === "approved" ? "mesa_join_approved" : "mesa_join_rejected", id, mesa);
      return updated;
    });
  }

  async setLink(account: MesaAccount, id: string, enabled: boolean) {
    return this.firestore.runTransaction(async (transaction) => {
      const ref = this.mesa(id);
      const mesa = this.requireMesa(await transaction.get(ref), account.uid);
      if (enabled && mesa.visibility !== "private") throw new MesaError(409, "PRIVATE_MESA_REQUIRED", "O link de convite é para mesas privadas.");
      const token = enabled ? await this.reserveCode(transaction, id) : null;
      transaction.update(ref, { inviteToken: token });
      return token ? { url: `/mesas/convites/${token}` } : null;
    });
  }

  private async reserveCode(transaction: Transaction, mesaId: string) {
    const codes = this.firestore.collection("mesaInviteCodes");
    for (let attempt = 0; attempt < 4; attempt++) {
      const token = generateInviteCode();
      const ref = codes.doc(token);
      if ((await transaction.get(ref)).exists) continue;
      transaction.create(ref, { mesaId });
      return token;
    }
    throw new MesaError(503, "INVITE_CODE_UNAVAILABLE", "Não foi possível gerar o código. Tente novamente.");
  }

  async getLink(account: MesaAccount, id: string) {
    const mesa = this.requireMesa(await this.mesa(id).get(), account.uid);
    return { url: mesa.visibility === "private" && mesa.inviteToken ? `/mesas/convites/${mesa.inviteToken}` : null };
  }

  async getLinkedMesa(account: MesaAccount, token: string) {
    const { docs } = await this.firestore.collection("mesas").where("inviteToken", "==", token).limit(1).get();
    const doc = docs[0];
    const mesa = doc?.data() as StoredMesa | undefined;
    if (!doc || !mesa || mesa.visibility !== "private" || !canParticipate(mesa, account.birthDate)) {
      throw new MesaError(404, "INVITE_LINK_NOT_FOUND", "Link de convite indisponível.");
    }
    return summary(doc.id, mesa);
  }

  private mesa(id: string) { return this.firestore.collection("mesas").doc(id); }

  private entries(id: string, kind: "invites" | "joinRequests") {
    return this.firestore.collection(`mesas/${id}/${kind}`);
  }

  private requireMesa(doc: DocumentSnapshot, owner?: string) {
    const mesa = doc.data() as StoredMesa | undefined;
    if (!mesa || (owner !== undefined && mesa.masterUid !== owner)) {
      throw new MesaError(404, "MESA_NOT_FOUND", "Mesa não encontrada.");
    }
    return mesa;
  }

  private requireEligibility(mesa: StoredMesa, birthDate?: string) {
    if (!canParticipate(mesa, birthDate)) throw new MesaError(403, "ACCOUNT_INELIGIBLE", "A conta não pode participar desta mesa.");
  }

  private requireCandidate(mesa: StoredMesa, uid: string) {
    if (mesa.masterUid === uid || mesa.playerUids?.includes(uid)) {
      throw new MesaError(409, "ALREADY_PARTICIPATING", "A conta já participa desta mesa.");
    }
  }

  private async supersedePending(transaction: Transaction, ref: DocumentReference, decidedAt: string) {
    const entry = await transaction.get(ref);
    if (entry.data()?.status === "pending") transaction.update(ref, { status: "superseded", decidedAt });
  }

  private admit(transaction: Transaction, ref: DocumentReference, mesa: StoredMesa, uid: string) {
    if (!mesa.playerUids?.includes(uid)) transaction.update(ref, { playerUids: [...(mesa.playerUids ?? []), uid] });
  }

  private notify(transaction: Transaction, actor: MesaAccount, recipientUid: string, type: NotificationType, mesaId: string, mesa: StoredMesa) {
    this.notifications.publish(transaction, {
      recipientUid, actorUid: actor.uid, actorUsername: actor.username ?? null, type, mesaId, mesaName: mesa.name,
    });
  }

  private async page(query: Query, { limit, cursor }: Page) {
    query = query.orderBy(FieldPath.documentId());
    if (cursor) query = query.startAfter(cursor);
    const { docs } = await query.limit(limit + 1).get();
    return { docs: docs.slice(0, limit), nextCursor: docs.length > limit ? docs[limit - 1].id : null };
  }
}
