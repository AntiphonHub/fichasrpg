import { randomUUID } from "node:crypto";
import { FieldPath, type Firestore, type Transaction } from "firebase-admin/firestore";

export type NotificationType =
  | "mesa_invite_received"
  | "mesa_invite_accepted"
  | "mesa_invite_declined"
  | "mesa_invite_cancelled"
  | "mesa_join_requested"
  | "mesa_join_approved"
  | "mesa_join_rejected";

type Event = {
  recipientUid: string;
  actorUid: string;
  actorUsername: string | null;
  type: NotificationType;
  mesaId: string;
  mesaName: string;
};
type StoredNotification = Event & { createdAt: string; readAt: string | null };

export class NotificationsService {
  constructor(private readonly firestore: Pick<Firestore, "collection" | "runTransaction">) {}

  publish(transaction: Transaction, event: Event) {
    const now = new Date();
    const id = `${String(now.getTime()).padStart(13, "0")}-${randomUUID()}`;
    const ref = this.firestore.collection("notifications").doc(id);
    transaction.create(ref, { ...event, createdAt: now.toISOString(), readAt: null });
  }

  async list(uid: string, limit: number, cursor?: string) {
    let query = this.firestore.collection("notifications").where("recipientUid", "==", uid).orderBy(FieldPath.documentId(), "desc");
    if (cursor) query = query.startAfter(cursor);
    const { docs } = await query.limit(limit + 1).get();
    const notifications = docs.slice(0, limit).map((doc) => this.present(doc.id, doc.data() as StoredNotification));
    return { notifications, nextCursor: docs.length > limit ? notifications[notifications.length - 1].id : null };
  }

  async markRead(uid: string, id: string) {
    const ref = this.firestore.collection("notifications").doc(id);
    return this.firestore.runTransaction(async (transaction) => {
      const doc = await transaction.get(ref);
      const item = doc.data() as StoredNotification | undefined;
      if (!item || item.recipientUid !== uid) return null;
      const readAt = item.readAt ?? new Date().toISOString();
      if (item.readAt === null) transaction.update(ref, { readAt });
      return this.present(id, { ...item, readAt });
    });
  }

  private present(id: string, { recipientUid: _recipient, ...item }: StoredNotification) {
    return { id, ...item };
  }
}
