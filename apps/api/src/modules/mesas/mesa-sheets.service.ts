import type { Firestore } from "firebase-admin/firestore";
import { z } from "zod";
import { idSchema, type SheetField } from "../sistemas/sistemas.schema";
import { MesaError, type MesaAccount, type StoredMesa, requireMesaViewer } from "./mesas.service";

const fieldValue = z.union([z.string().max(4000), z.number(), z.boolean(), z.null()]);
const valuesSchema = z.record(idSchema, fieldValue);
const repeatedRow = z.strictObject({ id: idSchema, values: valuesSchema });
const item = z.strictObject({
  id: idSchema,
  name: z.string().trim().min(1).max(120),
  quantity: z.number().int().min(1).max(99999),
  notes: z.string().trim().max(1000),
});

export const sheetInputSchema = z.strictObject({
  revision: z.number().int().min(0),
  systemRevision: z.number().int().positive(),
  name: z.string().trim().min(1).max(120),
  values: valuesSchema,
  rows: z.record(idSchema, z.array(repeatedRow).max(100)),
  inventory: z.array(item).max(100),
}).refine(({ inventory, rows }) =>
  new Set(inventory.map(({ id }) => id)).size === inventory.length
  && Object.values(rows).every((entries) => new Set(entries.map(({ id }) => id)).size === entries.length),
  "Os identificadores dos itens e das linhas devem ser únicos.",
);

type SheetInput = z.infer<typeof sheetInputSchema>;
type StoredSheet = Omit<SheetInput, "systemRevision">;
type Values = StoredSheet["values"];
const empty: StoredSheet = { revision: 0, name: "", values: {}, rows: {}, inventory: [] };

function ownValue<T>(record: Record<string, T>, id: string): T | undefined {
  return Object.prototype.hasOwnProperty.call(record, id) ? record[id] : undefined;
}

function definition(mesa: StoredMesa) {
  const ordinary = mesa.system.sections.filter((section) => !section.repeatable).flatMap(({ fields }) => fields);
  const repeated = new Map(mesa.system.sections.filter((section) => section.repeatable).map(({ id, fields }) => [id, fields]));
  return { ordinary, repeated };
}

function accepts(field: SheetField, value: Values[string]) {
  if (value === null) return true;
  if (field.type === "select") return field.options.some(({ id }) => id === value);
  return typeof value === (field.type === "checkbox" ? "boolean" : field.type === "text" ? "string" : "number");
}

function validateValues(values: Values, fields: SheetField[]) {
  const byId = new Map(fields.map((field) => [field.id, field]));
  for (const [id, value] of Object.entries(values)) {
    const field = byId.get(id);
    if (!field || !accepts(field, value)) {
      throw new MesaError(400, "INVALID_SHEET_VALUE", field ? `Confira o valor de ${field.name}.` : "A ficha contém um campo que não está no sistema da mesa.");
    }
  }
}

function visibleValues(values: Values, fields: SheetField[]): Values {
  return Object.fromEntries(fields.flatMap((field) => {
    const value = ownValue(values, field.id);
    if (value !== undefined && accepts(field, value)) return [[field.id, value]];
    return field.defaultValue === undefined ? [] : [[field.id, field.defaultValue]];
  }));
}

function preserveArchived(previous: Values, current: Values, fields: SheetField[]) {
  const active = new Set(fields.map(({ id }) => id));
  return { ...Object.fromEntries(Object.entries(previous).filter(([id]) => !active.has(id))), ...current };
}

function present(mesa: StoredMesa, sheet: StoredSheet) {
  const { ordinary, repeated } = definition(mesa);
  const rows = Object.fromEntries([...repeated].map(([id, fields]) => [
    id, (ownValue(sheet.rows, id) ?? []).map((row) => ({ ...row, values: visibleValues(row.values, fields) })),
  ]));
  return { ...sheet, systemRevision: mesa.system.revision, values: visibleValues(sheet.values, ordinary), rows };
}

export class MesaSheetsService {
  constructor(private readonly firestore: Pick<Firestore, "collection" | "runTransaction">) {}

  async get(account: MesaAccount, id: string, ownerUid: string) {
    const mesaDoc = await this.firestore.collection("mesas").doc(id).get();
    const mesa = this.requireSheet(mesaDoc.data() as StoredMesa | undefined, account, ownerUid);
    const sheet = (await this.sheet(id, ownerUid).get()).data() as StoredSheet | undefined;
    return present(mesa, sheet ?? empty);
  }

  async save(account: MesaAccount, id: string, ownerUid: string, input: SheetInput) {
    return this.firestore.runTransaction(async (transaction) => {
      const mesaRef = this.firestore.collection("mesas").doc(id);
      const mesa = this.requireSheet((await transaction.get(mesaRef)).data() as StoredMesa | undefined, account, ownerUid, true);
      const ref = this.sheet(id, ownerUid);
      const previous = ((await transaction.get(ref)).data() as StoredSheet | undefined) ?? empty;
      if (input.revision !== previous.revision || input.systemRevision !== mesa.system.revision) {
        throw new MesaError(409, "SHEET_REVISION_CONFLICT", "A ficha ou o sistema mudou. Recarregue a ficha antes de salvar.");
      }
      const { ordinary, repeated } = definition(mesa);
      validateValues(input.values, ordinary);
      const rows: StoredSheet["rows"] = { ...previous.rows };
      for (const sectionId of Object.keys(input.rows)) {
        if (!repeated.has(sectionId)) throw new MesaError(400, "INVALID_SHEET_SECTION", "A ficha contém uma seção que não está no sistema da mesa.");
      }
      for (const [sectionId, fields] of repeated) {
        const prior = ownValue(previous.rows, sectionId) ?? [];
        const incoming = ownValue(input.rows, sectionId) ?? [];
        const storedRows = new Map(prior.map((row) => [row.id, row.values]));
        rows[sectionId] = incoming.map((row) => {
          validateValues(row.values, fields);
          return { ...row, values: preserveArchived(storedRows.get(row.id) ?? {}, row.values, fields) };
        });
      }
      const sheet: StoredSheet = {
        revision: previous.revision + 1, name: input.name,
        values: preserveArchived(previous.values, input.values, ordinary),
        rows, inventory: input.inventory,
      };
      if (Buffer.byteLength(JSON.stringify(sheet)) > 350 * 1024) {
        throw new MesaError(400, "SHEET_SIZE_LIMIT", "A ficha excedeu o tamanho máximo.");
      }
      transaction.set(ref, sheet);
      return present(mesa, sheet);
    });
  }

  private sheet(id: string, ownerUid: string) {
    return this.firestore.collection(`mesas/${id}/fichas`).doc(ownerUid);
  }

  private requireSheet(stored: StoredMesa | undefined, account: MesaAccount, ownerUid: string, writing = false) {
    const mesa = requireMesaViewer(stored, account);
    const allowed = account.uid === ownerUid || (!writing && mesa.masterUid === account.uid);
    if (!allowed || !mesa.playerUids?.includes(ownerUid)) {
      throw new MesaError(404, "SHEET_NOT_FOUND", "Ficha não encontrada.");
    }
    return mesa;
  }
}
