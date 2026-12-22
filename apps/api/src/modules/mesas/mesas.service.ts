import type { S3Client } from "bun";
import { FieldPath, type Firestore } from "firebase-admin/firestore";
import { z } from "zod";
import type { SheetField, SheetSystem, UpdateSystem } from "../sistemas/sistemas.schema";
import type { SistemasService } from "../sistemas/sistemas.service";
import { settingsSchema, type CreateMesa, type ListMesas, type MesaSettings, type UpdateSettings } from "./mesas.schema";

type BaseSystem = { kind: "preset"; id: string; name: string; revision: number };
type StoredSystem = SheetSystem & { revision: number; archivedFields: SheetField[]; baseSystems?: BaseSystem[] };
type Mesa = MesaSettings & { masterUid: string; system: StoredSystem; createdAt: string; updatedAt: string; coverImageUrl: string | null };
export type StoredMesa = Omit<Mesa, "coverImageUrl"> & {
  coverImageUrl?: string | null;
  coverImage?: { key: string; contentType: string };
  playerUids?: string[];
  inviteToken?: string | null;
};
type MesaRole = "master" | "player";
export type MesaAccount = { uid: string; birthDate?: string; username?: string };

function isAdult(birthDate: string | undefined) {
  if (!z.iso.date().safeParse(birthDate).success || !birthDate) return false;
  const today = new Date().toISOString().slice(0, 10);
  const cutoff = `${Number(today.slice(0, 4)) - 18}${today.slice(4)}`;
  return birthDate <= cutoff;
}

export function canParticipate(mesa: Pick<StoredMesa, "adultsOnly">, birthDate?: string) {
  return !mesa.adultsOnly || isAdult(birthDate);
}

export function isRecruiting(mesa: StoredMesa) {
  return mesa.visibility === "public" && mesa.recruitmentOpen;
}

export class MesaError extends Error {
  constructor(public readonly status: 400 | 403 | 404 | 409 | 413 | 503, public readonly code: string, message: string) {
    super(message);
  }
}

export function requireMesaViewer(mesa: StoredMesa | undefined, account: MesaAccount) {
  if (!mesa || (mesa.masterUid !== account.uid && !(mesa.playerUids?.includes(account.uid) && canParticipate(mesa, account.birthDate)))) {
    throw new MesaError(404, "MESA_NOT_FOUND", "Mesa não encontrada.");
  }
  return mesa;
}

export class MesasService {
  constructor(
    private readonly firestore: Pick<Firestore, "collection" | "runTransaction">,
    private readonly coverStorage: S3Client | null,
    private readonly sistemas: SistemasService,
  ) {}

  async create(masterUid: string, { presetId, system: customSystem, ...settings }: CreateMesa, image?: File) {
    const preset = presetId ? this.sistemas.getPreset(presetId) : null;
    if (presetId && !preset) throw new MesaError(404, "PRESET_NOT_FOUND", "Preset não encontrado.");
    const model = customSystem ?? preset?.system;
    if (!model) throw new MesaError(400, "INVALID_INPUT", "Crie um sistema ou escolha um preset.");
    const system: StoredSystem = { ...structuredClone(model), revision: 1, archivedFields: [] };
    if (preset) system.baseSystems = [{ kind: "preset", id: preset.id, name: preset.name, revision: preset.revision }];
    const ref = this.firestore.collection("mesas").doc();
    const now = new Date().toISOString();
    const mesa: Mesa = {
      ...settings, masterUid, system,
      createdAt: now, updatedAt: now, coverImageUrl: image ? `/mesas/${ref.id}/cover` : null,
    };
    if (!image) {
      await ref.create(mesa);
      return { id: ref.id, ...mesa };
    }

    const storage = this.coverStorage;
    if (!storage) throw new MesaError(503, "COVER_STORAGE_UNAVAILABLE", "O armazenamento de capas está indisponível.");
    const coverImage = { key: `mesas/${ref.id}/cover`, contentType: image.type };
    try {
      await storage.write(coverImage.key, image, { type: coverImage.contentType });
    } catch {
      await storage.delete(coverImage.key).catch(() => console.error("Falha na limpeza de uma capa após erro de upload."));
      throw new MesaError(503, "COVER_STORAGE_UNAVAILABLE", "Não foi possível enviar a capa.");
    }

    try {
      await ref.create({ ...mesa, coverImage });
    } catch (error) {
      // Uma falha na resposta pode ocorrer após a gravação. Confirme antes de apagar a capa.
      const stored = await ref.get().catch(() => null);
      if (stored?.data()?.coverImage?.key === coverImage.key) return { id: ref.id, ...mesa };
      if (stored && !stored.exists) {
        await storage.delete(coverImage.key).catch(() => console.error("Falha na limpeza de uma capa sem mesa."));
      }
      throw error;
    }
    return { id: ref.id, ...mesa };
  }

  async list(account: { uid: string; birthDate?: string }, filters: ListMesas) {
    const { role, limit, cursor, system, visibility, usesAi, recruitmentOpen, adultsOnly } = filters;
    const canEnterAdultTables = isAdult(account.birthDate);
    const collection = this.firestore.collection("mesas");

    const listRole = async (role: MesaRole) => {
      if (role === "player" && !canEnterAdultTables && adultsOnly === true) return [];
      let query = role === "master"
        ? collection.where("masterUid", "==", account.uid)
        : collection.where("playerUids", "array-contains", account.uid);
      const exactFilters = {
        "system.name": system, visibility, usesAi, recruitmentOpen,
        adultsOnly: role === "player" && !canEnterAdultTables ? false : adultsOnly,
      };
      for (const [field, value] of Object.entries(exactFilters)) {
        if (value !== undefined) query = query.where(field, "==", value);
      }
      query = query.orderBy(FieldPath.documentId());
      if (cursor) query = query.startAfter(cursor);

      const { docs } = await query.limit(limit + 1).get();
      return docs.map((doc) => {
        const { system, ...mesa } = this.presentMesa(doc.data() as StoredMesa);
        return { id: doc.id, ...mesa, systemName: system.name, role };
      });
    };

    const roles: MesaRole[] = role === "all" ? ["master", "player"] : [role];
    const pages = await Promise.all(roles.map(listRole));
    const unique = new Map(pages.flat().reverse().map((mesa) => [mesa.id, mesa]));
    const sorted = [...unique.values()].sort((a, b) => (a.id < b.id ? -1 : 1));
    const mesas = sorted.slice(0, limit);
    return { mesas, nextCursor: sorted.length > limit ? mesas[mesas.length - 1].id : null };
  }

  async get(account: MesaAccount, id: string) {
    const doc = await this.firestore.collection("mesas").doc(id).get();
    const mesa = requireMesaViewer(doc.data() as StoredMesa | undefined, account);
    const details = { id: doc.id, ...this.presentMesa(mesa) };
    return mesa.masterUid === account.uid ? details : { ...details, master: await this.publicProfile(mesa.masterUid) };
  }

  async listPlayers(account: MesaAccount, id: string, { limit, cursor }: Pick<ListMesas, "limit" | "cursor">) {
    const doc = await this.firestore.collection("mesas").doc(id).get();
    const mesa = requireMesaViewer(doc.data() as StoredMesa | undefined, account);

    const ids = [...new Set(mesa.playerUids ?? [])].sort();
    const remaining = cursor ? ids.filter((uid) => uid > cursor) : ids;
    const page = remaining.slice(0, limit);
    const jogadores = await Promise.all(page.map((uid) => this.publicProfile(uid)));
    return { jogadores, nextCursor: remaining.length > limit ? page[limit - 1] : null };
  }

  private async publicProfile(uid: string) {
    const profile = (await this.firestore.collection("users").doc(uid).get()).data();
    return {
      uid,
      username: typeof profile?.username === "string" ? profile.username : null,
      displayName: typeof profile?.displayName === "string" ? profile.displayName : null,
    };
  }

  async readCover(account: { uid: string; birthDate?: string }, id: string) {
    const doc = await this.firestore.collection("mesas").doc(id).get();
    const mesa = doc.data() as StoredMesa | undefined;
    const canView = mesa && (mesa.masterUid === account.uid || (
      canParticipate(mesa, account.birthDate) && (isRecruiting(mesa) || mesa.playerUids?.includes(account.uid))
    ));
    const cover = mesa?.coverImage;
    if (!cover || !canView) {
      throw new MesaError(404, "COVER_NOT_FOUND", "Capa não encontrada.");
    }
    if (!this.coverStorage) throw new MesaError(503, "COVER_STORAGE_UNAVAILABLE", "O armazenamento de capas está indisponível.");
    try {
      const bytes = await this.coverStorage.file(cover.key).arrayBuffer();
      return { bytes, contentType: cover.contentType };
    } catch (error) {
      if (typeof error === "object" && error !== null && "code" in error && error.code === "NoSuchKey") {
        throw new MesaError(404, "COVER_NOT_FOUND", "Capa não encontrada.");
      }
      throw new MesaError(503, "COVER_STORAGE_UNAVAILABLE", "Não foi possível carregar a capa.");
    }
  }

  updateSettings(masterUid: string, id: string, input: UpdateSettings) {
    return this.update(masterUid, id, (mesa) => {
      const { masterUid: _owner, system: _system, createdAt: _created, updatedAt: _updated, coverImageUrl: _cover, ...settings } = mesa;
      const next = { ...settings, ...input };
      if (input.visibility === "private" && input.recruitmentOpen === undefined) next.recruitmentOpen = false;
      const validated = settingsSchema.parse(next);
      return validated.visibility === "public" ? { ...validated, inviteToken: null } : validated;
    });
  }

  updateSystem(masterUid: string, id: string, { revision, ...input }: UpdateSystem) {
    return this.update(masterUid, id, ({ system }) => {
      if (revision !== system.revision) {
        throw new MesaError(409, "SYSTEM_REVISION_CONFLICT", "O sistema foi alterado. Recarregue antes de salvar.");
      }

      const current = system.sections.flatMap((section) => section.fields);
      const currentById = new Map(current.map((field) => [field.id, field]));
      const archivedIds = new Set(system.archivedFields.map((field) => field.id));
      const next = input.sections.flatMap((section) => section.fields);
      for (const field of next) {
        const previous = currentById.get(field.id);
        if (archivedIds.has(field.id) || (previous && previous.type !== field.type)) {
          throw new MesaError(409, "SYSTEM_MIGRATION_REQUIRED", "A alteração de tipo ou reutilização de um campo arquivado exige migração.");
        }
      }

      const activeIds = new Set(next.map((field) => field.id));
      const archivedFields = [...system.archivedFields, ...current.filter((field) => !activeIds.has(field.id))];
      if (archivedFields.length + next.length > 200) {
        throw new MesaError(409, "SYSTEM_FIELD_LIMIT", "O sistema atingiu o limite de 200 campos ativos e arquivados.");
      }
      const nextSystem = { ...system, ...input, revision: revision + 1, archivedFields };
      if (Buffer.byteLength(JSON.stringify(nextSystem)) > 700 * 1024) {
        throw new MesaError(409, "SYSTEM_SIZE_LIMIT", "O sistema atingiu o limite de tamanho com os campos arquivados.");
      }
      return { system: nextSystem };
    });
  }

  private requireOwner(masterUid: string, data: FirebaseFirestore.DocumentData | undefined) {
    const stored = data as StoredMesa | undefined;
    if (!stored || stored.masterUid !== masterUid) throw new MesaError(404, "MESA_NOT_FOUND", "Mesa não encontrada.");
    return this.presentMesa(stored);
  }

  private presentMesa({ playerUids: _players, coverImage: _cover, inviteToken: _link, coverImageUrl = null, ...mesa }: StoredMesa): Mesa {
    return { ...mesa, coverImageUrl };
  }

  private async update(masterUid: string, id: string, change: (mesa: Mesa) => Partial<MesaSettings & { system: StoredSystem; inviteToken: null }>) {
    const ref = this.firestore.collection("mesas").doc(id);
    return this.firestore.runTransaction(async (transaction) => {
      const doc = await transaction.get(ref);
      const mesa = this.requireOwner(masterUid, doc.data());
      const update = { ...change(mesa), updatedAt: new Date().toISOString() };
      transaction.update(ref, update);
      return { id, ...this.presentMesa({ ...mesa, ...update }) };
    });
  }
}
