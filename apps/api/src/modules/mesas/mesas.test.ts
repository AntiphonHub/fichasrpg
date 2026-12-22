import { afterEach, describe, expect, spyOn, test } from "bun:test";
import { S3Client } from "bun";
import type { DecodedIdToken } from "firebase-admin/auth";
import type { CollectionReference, Transaction } from "firebase-admin/firestore";
import { firebaseAuth, firestore } from "../../config/firebase";
import { createApp } from "../../index";

type Data = Record<string, unknown>;

const system = {
  name: "Meu sistema",
  sections: [{ id: "recursos", name: "Recursos", fields: [
    { id: "pv", name: "PV", type: "number", defaultValue: 18, quickAdjust: { maximumFieldId: "pv-max" } },
    { id: "pv-max", name: "PV máximo", type: "number", defaultValue: 20 },
    { id: "notas", name: "Notas", type: "text" },
  ] }],
};

const draft = {
  name: "  A Fortaleza  ", description: "Uma campanha de exploração.", visibility: "private",
  adultsOnly: true, usesAi: false, contentWarning: "Gore", system,
};

const schedule = { startDate: "2027-03-13", time: "19:30", timeZone: "America/Sao_Paulo", recurrence: "weekly" };

function setup(client?: S3Client) {
  const docs = new Map<string, Data>([
    ["users/mestre", { uid: "mestre", birthDate: "1990-04-11" }],
    ["users/outro", { uid: "outro", username: "outro", birthDate: "1992-01-01" }],
    ["users/menor", { uid: "menor", birthDate: "2015-05-12" }],
    ["users/sem-data", { uid: "sem-data" }],
    ["usernames/outro", { uid: "outro" }],
  ]);
  let nextId = 0;
  let pending = Promise.resolve();
  let createFailure: "before-write" | "after-write" | undefined;
  let failNotification = false;
  const app = createApp(client ?? null);

  function snapshot(path: string) {
    return { id: path.slice(path.lastIndexOf("/") + 1), exists: docs.has(path), data: () => structuredClone(docs.get(path)) };
  }

  spyOn(firebaseAuth, "verifyIdToken").mockImplementation(async (uid): Promise<DecodedIdToken> => ({
    uid, sub: uid, aud: "test-project", iss: "https://securetoken.google.com/test-project",
    auth_time: 1000, iat: 1000, exp: 4600, email: `${uid}@example.com`, email_verified: true,
    firebase: { identities: {}, sign_in_provider: "password" },
  }));

  spyOn(firestore, "collection").mockImplementation((collection) => ({
    doc(id = `mesa_${++nextId}`) {
      const path = `${collection}/${id}`;
      return {
        id, path,
        get: async () => snapshot(path),
        async create(data: Data) {
          if (createFailure === "before-write") throw new Error("Firestore indisponível");
          if (docs.has(path)) throw new Error("Documento existente");
          docs.set(path, structuredClone(data));
          if (createFailure === "after-write") throw new Error("Resposta do Firestore interrompida");
        },
      };
    },
    where(field: string, operator: string, value: unknown) {
      const filters: Array<[string, string, unknown]> = [[field, operator, value]];
      let cursor = "";
      let limit = Number.POSITIVE_INFINITY;
      let descending = false;
      const query = {
        where: (field: string, operator: string, value: unknown) => { filters.push([field, operator, value]); return query; },
        orderBy: (_field: unknown, direction: string) => { descending = direction === "desc"; return query; },
        startAfter: (id: string) => { cursor = id; return query; },
        limit: (size: number) => { limit = size; return query; },
        get: async () => ({ docs: [...docs.keys()].sort((a, b) => a < b ? (descending ? 1 : -1) : (descending ? -1 : 1)).filter((path) => {
          if (!path.startsWith(`${collection}/`) || path.slice(collection.length + 1).includes("/")) return false;
          if (cursor && (descending ? path >= `${collection}/${cursor}` : path <= `${collection}/${cursor}`)) return false;
          return filters.every(([field, operator, value]) => {
            const actual = field.split(".").reduce<unknown>((data, key) => (data as Data | undefined)?.[key], docs.get(path));
            if (operator === "==") return actual === value;
            if (operator === "array-contains") return Array.isArray(actual) && actual.includes(value);
            throw new Error("Operador inesperado");
          });
        }).slice(0, limit).map(snapshot) }),
      };
      return query;
    },
  }) as unknown as CollectionReference);

  spyOn(firestore, "runTransaction").mockImplementation(async (run) => {
    const previous = pending;
    let release!: () => void;
    pending = new Promise<void>((resolve) => { release = resolve; });
    await previous;
    try {
      const writes = new Map<string, Data>();
      const result = await run({
        get: async (ref: { path: string }) => snapshot(ref.path),
        create: (ref: { path: string }, data: Data) => {
          if (failNotification && ref.path.startsWith("notifications/")) throw new Error("Falha na gravação da notificação");
          if (docs.has(ref.path)) throw new Error("Documento existente");
          writes.set(ref.path, structuredClone(data));
        },
        set: (ref: { path: string }, data: Data) => writes.set(ref.path, structuredClone(data)),
        update: (ref: { path: string }, data: Data) => {
          if (!docs.has(ref.path)) throw new Error("Documento ausente");
          writes.set(ref.path, { ...docs.get(ref.path), ...structuredClone(data) });
        },
      } as unknown as Transaction);
      for (const [path, data] of writes) docs.set(path, data);
      return result;
    } finally {
      release();
    }
  });

  const request = (method: string, path = "/mesas", body?: unknown, uid: string | null = "mestre") =>
    app.handle(new Request(`http://localhost${path}`, {
      method,
      headers: {
        ...(uid === null ? {} : { authorization: `Bearer ${uid}` }),
      ...(body === undefined || body instanceof FormData ? {} : { "content-type": "application/json" }),
      },
    ...(body === undefined ? {} : { body: body instanceof FormData ? body : JSON.stringify(body) }),
    }));

  const create = async (body: Data = draft, uid = "mestre") => {
    const response = await request("POST", "/mesas", body, uid);
    expect(response.status).toBe(201);
    return response.json();
  };

  const seedPlayers = (id: string, playerUids: string[]) => {
    const path = `mesas/${id}`;
    docs.set(path, { ...docs.get(path), playerUids });
  };

  return {
    request, create, seedPlayers, docs,
    setCreateFailure: (mode: typeof createFailure) => { createFailure = mode; },
    setNotificationFailure: (value: boolean) => { failNotification = value; },
  };
}

const png = Uint8Array.from(Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jMZkAAAAASUVORK5CYII=", "base64"));

test("lista somente os jogadores admitidos e os campos públicos do perfil, com paginação", async () => {
  const { create, request, seedPlayers, docs } = setup();
  const { id } = await create();
  docs.set("users/outro", { ...docs.get("users/outro"), displayName: "Outro Jogador" });
  seedPlayers(id, ["perfil-ausente", "outro"]);
  const path = `/mesas/${id}/jogadores`;
  const first = await request("GET", `${path}?limit=1`);
  expect(first.status).toBe(200);
  expect(await first.json()).toEqual({
    jogadores: [{ uid: "outro", username: "outro", displayName: "Outro Jogador" }],
    nextCursor: "outro",
  });
  const second = await request("GET", `${path}?limit=1&cursor=outro`);
  expect(await second.json()).toEqual({
    jogadores: [{ uid: "perfil-ausente", username: null, displayName: null }],
    nextCursor: null,
  });
  expect((await request("GET", path, undefined, "outro")).status).toBe(200);
  seedPlayers(id, ["menor"]);
  expect((await request("GET", path, undefined, "outro")).status).toBe(404);
  expect((await request("GET", path, undefined, "menor")).status).toBe(404);
  expect((await request("GET", path, undefined, null)).status).toBe(401);
});

test("jogador admitido vê o perfil público do mestre e não acessa a gestão da mesa", async () => {
  const { create, request, seedPlayers, docs } = setup();
  const { id } = await create(draft);
  const mesa = `/mesas/${id}`;
  seedPlayers(id, ["outro", "menor"]);
  docs.set("users/mestre", { ...docs.get("users/mestre"), username: "mestre", displayName: "Mestre da mesa" });
  const details = await (await request("GET", mesa, undefined, "outro")).json();
  expect(details.master).toEqual({ uid: "mestre", username: "mestre", displayName: "Mestre da mesa" });
  for (const kind of ["convites", "solicitacoes"] as const) {
    expect((await request("GET", `${mesa}/${kind}`, undefined, "outro")).status).toBe(404);
    expect((await request("GET", `${mesa}/${kind}`, undefined, "menor")).status).toBe(404);
    expect((await request("GET", `${mesa}/${kind}`, undefined, "sem-data")).status).toBe(404);
  }
  expect((await request("GET", `${mesa}/link-convite`, undefined, "outro")).status).toBe(404);
  expect((await request("POST", `${mesa}/convites`, { username: "outro" }, "outro")).status).toBe(404);
  expect((await request("PATCH", `${mesa}/solicitacoes/menor`, { decision: "approve" }, "outro")).status).toBe(404);
});

function mesaForm(image?: Blob, data: unknown = draft) {
  const form = new FormData();
  form.set("mesa", JSON.stringify(data));
  if (image) form.set("coverImage", image, "cover.png");
  return form;
}

test("salva ficha e inventário do jogador, com revisão para evitar perda de alterações", async () => {
  const { create, request, seedPlayers } = setup();
  const { id } = await create({ ...draft, adultsOnly: false });
  seedPlayers(id, ["outro", "menor"]);
  const path = `/mesas/${id}/fichas/outro`;
  const initial = await request("GET", path, undefined, "outro");
  expect(initial.status).toBe(200);
  expect(await initial.json()).toMatchObject({ revision: 0, systemRevision: 1, inventory: [] });
  const input = { revision: 0, systemRevision: 1, name: "Lia", values: { pv: 14 }, rows: {},
    inventory: [{ id: "tocha", name: "Tocha", quantity: 2, notes: "" }] };
  const saved = await request("PUT", path, input, "outro");
  expect(saved.status).toBe(200);
  expect(await saved.json()).toMatchObject({ ...input, revision: 1 });
  expect(await (await request("GET", path)).json()).toMatchObject({ ...input, revision: 1 });
  expect((await request("PUT", path, input, "outro")).status).toBe(409);
  expect((await request("PUT", path, { ...input, revision: 1, values: { pv: "14" } }, "outro")).status).toBe(400);
  expect((await request("PUT", path, { ...input, revision: 1, systemRevision: 2 }, "outro")).status).toBe(409);
  const roster = await (await request("GET", `/mesas/${id}/jogadores`, undefined, "menor")).json();
  expect(roster.jogadores.find((player: { uid: string }) => player.uid === "outro"))
    .toEqual({ uid: "outro", username: "outro", displayName: null });
  for (const viewer of ["menor", "sem-data"]) {
    expect((await request("GET", path, undefined, viewer)).status).toBe(404);
    expect((await request("PUT", path, input, viewer)).status).toBe(404);
  }
  expect((await request("PUT", path, input)).status).toBe(404);
});

test("mantém valores arquivados e valida opções em seções repetíveis", async () => {
  const { create, request, seedPlayers, docs } = setup();
  const training = {
    id: "treinos", name: "Treinos", repeatable: true,
    fields: [{ id: "nivel", name: "Nível", type: "select", options: [{ id: "iniciante", name: "Iniciante" }] }],
  };
  const { id } = await create({ ...draft, system: { ...system, sections: [...system.sections, training] } });
  seedPlayers(id, ["outro"]);
  const path = `/mesas/${id}/fichas/outro`;
  const input = { revision: 0, systemRevision: 1, name: "Lia", values: { notas: "Segredo", pv: 14 },
    rows: { treinos: [{ id: "treino-1", values: { nivel: "iniciante" } }] }, inventory: [] };
  expect((await request("PUT", path, input, "outro")).status).toBe(200);
  const invalid = { ...input, revision: 1, rows: { treinos: [{ id: "treino-1", values: { nivel: "inexistente" } }] } };
  expect((await request("PUT", path, invalid, "outro")).status).toBe(400);
  const revised = { ...system, sections: [
    { ...system.sections[0], fields: system.sections[0].fields.filter(({ id }) => id !== "notas") }, training,
  ] };
  expect((await request("PUT", `/mesas/${id}/sistema`, { ...revised, revision: 1 })).status).toBe(200);
  const read = await (await request("GET", path, undefined, "outro")).json();
  expect(read).toMatchObject({ systemRevision: 2, rows: input.rows });
  expect(read.values).not.toHaveProperty("notas");
  expect((await request("PUT", path, read, "outro")).status).toBe(200);
  expect(docs.get(`mesas/${id}/fichas/outro`)).toMatchObject({ values: { notas: "Segredo", pv: 14 } });
});

const testServers: Array<{ stop(closeActiveConnections?: boolean): void }> = [];

function setupR2({ failUpload = false } = {}) {
  const objects = new Map<string, { body: ArrayBuffer; type: string }>();
  const server = Bun.serve({
    hostname: "127.0.0.1", port: 0,
    async fetch(request) {
      const key = new URL(request.url).pathname;
      if (request.method === "PUT" && !failUpload) {
        objects.set(key, { body: await request.arrayBuffer(), type: request.headers.get("content-type") ?? "" });
        return new Response(null, { status: 200, headers: { etag: '"fake-etag"' } });
      }
      if (request.method === "DELETE") {
        objects.delete(key);
        return new Response(null, { status: 204 });
      }
      const object = objects.get(key);
      if (request.method === "GET" && object) {
        return new Response(object.body, { headers: { "content-type": object.type } });
      }
      return new Response("<Error><Code>NoSuchKey</Code></Error>", { status: failUpload ? 503 : 404 });
    },
  });
  testServers.push(server);
  const client = new S3Client({ endpoint: server.url.origin, bucket: "covers", accessKeyId: "fake", secretAccessKey: "fake-secret" });
  return { ...setup(client), objects, client };
}

afterEach(() => {
  for (const server of testServers.splice(0)) server.stop(true);
  const { verifyIdToken } = firebaseAuth;
  const { collection, runTransaction } = firestore;
  for (const method of [verifyIdToken, collection, runTransaction]) {
    if ("mockRestore" in method) (method.mockRestore as () => void)();
  }
});

describe("Mesas", () => {
  test("lista o preset D&D 2024 com a capa e entrega um modelo modular completo para adoção", async () => {
    const { request } = setup();
    expect((await request("GET", "/sistemas?scope=presets", undefined, null)).status).toBe(401);
    const catalog = await request("GET", "/sistemas?scope=presets");
    expect(catalog.status).toBe(200);
    const { sistemas } = await catalog.json();
    expect(sistemas).toMatchObject([{ id: "dnd-2024", revision: 1, coverImageUrl: "/sistemas/dnd-2024/cover" }]);
    const detail = await request("GET", "/sistemas/dnd-2024");
    expect(detail.status).toBe(200);
    const { system, catalog: options, attribution } = await detail.json();
    expect(options.classes).toHaveLength(12);
    expect(options.classes.find((entry: Data) => entry.id === "paladin")).toMatchObject({ hitDie: 10, saves: ["wis", "cha"] });
    expect(options.skills).toHaveLength(18);
    expect(options.backgrounds).toHaveLength(4);
    expect(options.species).toHaveLength(9);
    expect(attribution).toMatchObject({ title: "System Reference Document 5.2.1", license: "CC BY 4.0" });
    expect(system.sections.find((section: Data) => section.id === "skills").rows).toHaveLength(18);
    expect(system.sections.find((section: Data) => section.id === "spells").repeatable).toBe(true);
    const cover = await request("GET", sistemas[0].coverImageUrl);
    expect(cover.status).toBe(200);
    expect(cover.headers.get("content-type")).toBe("image/webp");
    expect(await cover.arrayBuffer()).toEqual(await Bun.file(new URL("../sistemas/assets/dnd-2024.webp", import.meta.url)).arrayBuffer());
  });

  test("lê no R2 a capa publicada do preset", async () => {
    const { request, client } = setupR2();
    await client.write("sistemas/presets/dnd-2024/v1/cover.webp", "imagem de teste do bucket", { type: "image/webp" });
    const cover = await request("GET", "/sistemas/dnd-2024/cover");
    expect(cover.status).toBe(200);
    expect(await cover.text()).toBe("imagem de teste do bucket");
  });

  test("adota o preset e conserva o crédito após alterar a cópia da mesa", async () => {
    const { request, create } = setup();
    const { system: _custom, ...settings } = draft;
    const first = await create({ ...settings, presetId: "dnd-2024" });
    const second = await create({ ...settings, presetId: "dnd-2024" });
    const { name, sections, baseSystems } = first.system;
    expect(baseSystems).toEqual([{ kind: "preset", id: "dnd-2024", name: "D&D 2024", revision: 1 }]);
    const edited = await request("PUT", `/mesas/${first.id}/sistema`, { name: "Minha campanha", sections, revision: 1 });
    expect(edited.status).toBe(200);
    expect((await edited.json()).system).toMatchObject({ name: "Minha campanha", revision: 2, baseSystems });
    expect((await (await request("GET", `/mesas/${second.id}`)).json()).system.name).toBe(name);
    expect((await (await request("GET", "/sistemas/dnd-2024")).json()).system.name).toBe(name);
    expect((await request("POST", "/mesas", { ...settings, presetId: "inexistente" })).status).toBe(404);
  });

  test("cria uma mesa multipart com um preset adaptado e capa própria", async () => {
    const { request, objects } = setupR2();
    const input = { ...draft, presetId: "dnd-2024", system: { ...system, name: "D&D da campanha" } };
    const response = await request("POST", "/mesas", mesaForm(new Blob([png], { type: "image/png" }), input));
    expect(response.status).toBe(201);
    const table = await response.json();
    expect(table.system).toMatchObject({ name: "D&D da campanha", baseSystems: [{ id: "dnd-2024", revision: 1 }] });
    expect(table.coverImageUrl).toBe(`/mesas/${table.id}/cover`);
    expect(objects.size).toBe(1);
  });

  test("valida as referências das linhas e as opções de seleção dos modelos modulares", async () => {
    const { request } = setup();
    const fields = [{ id: "prof", name: "Proficiência", type: "select", defaultValue: "fora", options: [{ id: "trained", name: "Treinada" }] }];
    const invalid = await request("POST", "/mesas", { ...draft, system: { ...system, sections: [{ id: "skills", name: "Perícias", fields }] } });
    expect(invalid.status).toBe(400);
    const validFields = [{ ...fields[0], defaultValue: "trained" }];
    const valid = await request("POST", "/mesas", { ...draft, system: { ...system, sections: [{
      id: "skills", name: "Perícias", fields: validFields, rows: [{ id: "athletics", name: "Atletismo", fieldIds: ["prof"] }],
    }] } });
    expect(valid.status).toBe(201);
    const invalidRow = await request("POST", "/mesas", { ...draft, system: { ...system, sections: [{
      id: "skills", name: "Perícias", fields: validFields, rows: [{ id: "athletics", name: "Atletismo", fieldIds: ["missing"] }],
    }] } });
    expect(invalidRow.status).toBe(400);
  });

  test("recusa máximo de um recurso referenciado em outra lista repetível", async () => {
    const { request } = setup();
    const sections = [
      { id: "resources", name: "Recursos", fields: [{ id: "value", name: "Atual", type: "number", quickAdjust: { maximumFieldId: "cap" } }] },
      { id: "slots", name: "Espaços", repeatable: true, fields: [{ id: "cap", name: "Máximo", type: "number" }] },
    ];
    expect((await request("POST", "/mesas", { ...draft, system: { ...system, sections } })).status).toBe(400);
  });
  test("convite por @ é entregue ao destinatário e o aceite notifica o mestre uma vez", async () => {
    const { request, create } = setup();
    const table = await create();
    const path = `/mesas/${table.id}`;
    const invited = await request("POST", `${path}/convites`, { username: " @OUTRO " });
    expect(invited.status).toBe(201);
    const repeated = await request("POST", `${path}/convites`, { username: "outro" });
    expect(repeated.status).toBe(200);

    const feed = await request("GET", "/notifications", undefined, "outro");
    expect(feed.status).toBe(200);
    const { notifications } = await feed.json();
    expect(notifications).toMatchObject([{ type: "mesa_invite_received", mesaId: table.id, actorUid: "mestre", readAt: null }]);
    const notificationPath = `/notifications/${notifications[0].id}/read`;
    expect((await request("PATCH", notificationPath)).status).toBe(404);
    const read = await request("PATCH", notificationPath, undefined, "outro");
    expect(read.status).toBe(200);
    const event = await read.json();
    expect(typeof event.readAt).toBe("string");
    expect(await (await request("PATCH", notificationPath, undefined, "outro")).json()).toEqual(event);

    const accept = `${path}/convites/me`;
    expect((await request("PATCH", accept, { decision: "accept" }, "menor")).status).toBe(404);
    expect((await request("GET", path, undefined, "outro")).status).toBe(404);
    const results = await Promise.all([
      request("PATCH", accept, { decision: "accept" }, "outro"),
      request("PATCH", accept, { decision: "accept" }, "outro"),
    ]);
    expect(results.map(({ status }) => status)).toEqual([200, 200]);
    expect((await request("GET", path, undefined, "outro")).status).toBe(200);
    const masterFeed = await (await request("GET", "/notifications")).json();
    expect(masterFeed.notifications).toMatchObject([{ type: "mesa_invite_accepted", mesaId: table.id, actorUid: "outro" }]);
  });

  test("descoberta pública e aprovação criam participação e notificam as duas contas", async () => {
    const { request, create } = setup();
    await create();
    await create({ ...draft, visibility: "public", schedule });
    await create({ ...draft, visibility: "public", schedule, recruitmentOpen: true });
    const table = await create({ ...draft, visibility: "public", schedule, recruitmentOpen: true, adultsOnly: false });
    const path = `/mesas/${table.id}`;
    const discovery = await request("GET", "/mesas/publicas", undefined, "menor");
    expect(discovery.status).toBe(200);
    const { mesas } = await discovery.json();
    expect(mesas).toMatchObject([{ id: table.id, contentWarning: "Gore", systemName: "Meu sistema" }]);
    expect(mesas[0]).not.toHaveProperty("system");

    const submit = () => request("POST", `${path}/solicitacoes`, undefined, "outro");
    expect((await Promise.all([submit(), submit()])).map(({ status }) => status).sort()).toEqual([200, 201]);
    expect((await request("GET", path, undefined, "outro")).status).toBe(404);
    const queue = await (await request("GET", `${path}/solicitacoes`)).json();
    expect(queue.solicitacoes).toMatchObject([{ uid: "outro", status: "pending", source: "public" }]);
    const decide = `${path}/solicitacoes/outro`;
    expect((await request("PATCH", decide, { decision: "approve" }, "outro")).status).toBe(404);
    expect((await request("PATCH", path, { recruitmentOpen: false })).status).toBe(200);
    expect((await request("POST", `${path}/solicitacoes`, undefined, "menor")).status).toBe(404);
    expect((await request("PATCH", decide, { decision: "approve" })).status).toBe(200);
    const joined = await (await request("GET", "/mesas?role=player", undefined, "outro")).json();
    expect(joined.mesas).toMatchObject([{ id: table.id, role: "player" }]);
    expect((await (await request("GET", "/notifications")).json()).notifications).toMatchObject([{ type: "mesa_join_requested", mesaId: table.id }]);
    expect((await (await request("GET", "/notifications", undefined, "outro")).json()).notifications).toMatchObject([{ type: "mesa_join_approved", mesaId: table.id }]);
  });

  test("revogar ou trocar o link preserva pedidos existentes e impede novos usos", async () => {
    const { request, create } = setup();
    const table = await create({ ...draft, adultsOnly: false });
    const path = `/mesas/${table.id}`;
    const linkPath = `${path}/link-convite`;
    const generated = await request("POST", linkPath);
    expect(generated.status).toBe(201);
    const { url } = await generated.json();
    expect(url).toMatch(/^\/mesas\/convites\/[2-9A-HJ-NP-Z]{5}-[2-9A-HJ-NP-Z]{5}$/);
    const typed = url.replace(/[2-9A-HJ-NP-Z]{5}-[2-9A-HJ-NP-Z]{5}$/, (code: string) => code.replace("-", "").toLowerCase());
    expect((await request("GET", typed, undefined, "outro")).status).toBe(200);
    expect((await request("POST", `${typed}/solicitacoes`, undefined, "outro")).status).toBe(201);
    expect((await request("GET", path, undefined, "outro")).status).toBe(404);
    const rotated = await (await request("POST", linkPath)).json();
    expect(rotated.url).not.toBe(url);
    expect((await request("POST", `${url}/solicitacoes`, undefined, "menor")).status).toBe(404);
    expect((await request("DELETE", linkPath)).status).toBe(204);
    expect((await request("GET", rotated.url, undefined, "menor")).status).toBe(404);
    expect((await request("PATCH", `${path}/solicitacoes/outro`, { decision: "approve" })).status).toBe(200);
  });

  test("aceita e preserva links de convite antigos no formato UUID", async () => {
    const { request, create, docs } = setup();
    const { id } = await create({ ...draft, adultsOnly: false });
    const mesa = `mesas/${id}`;
    const token = "731af742-3a4c-4c18-b902-230c7a551c32";
    const url = `/mesas/convites/${token}`;
    docs.set(mesa, { ...docs.get(mesa), inviteToken: token });
    expect(await (await request("GET", `/${mesa}/link-convite`)).json()).toEqual({ url });
    expect((await request("GET", url, undefined, "outro")).status).toBe(200);
    expect((await request("POST", `${url}/solicitacoes`, undefined, "outro")).status).toBe(201);
  });

  test("mesa alterada para 18+ impede aprovar um pedido de menor e permite recusar", async () => {
    const { request, create } = setup();
    const table = await create({ ...draft, visibility: "public", schedule, recruitmentOpen: true, adultsOnly: false });
    const path = `/mesas/${table.id}`;
    expect((await request("POST", `${path}/solicitacoes`, undefined, "menor")).status).toBe(201);
    expect((await request("PATCH", path, { adultsOnly: true })).status).toBe(200);
    expect((await request("PATCH", `${path}/solicitacoes/menor`, { decision: "approve" })).status).toBe(403);
    expect((await request("PATCH", `${path}/solicitacoes/menor`, { decision: "reject" })).status).toBe(200);
    expect((await (await request("GET", "/notifications", undefined, "menor")).json()).notifications).toMatchObject([{ type: "mesa_join_rejected", mesaId: table.id }]);
  });

  test.each(["public", "link"])("bloqueia convite para quem tem pedido pendente (%s)", async (source) => {
    const { request, create } = setup();
    const { id } = await create(source === "public"
      ? { ...draft, visibility: "public", schedule, recruitmentOpen: true }
      : draft);
    const path = `/mesas/${id}`;
    const entry = source === "public" ? path
      : (await (await request("POST", `${path}/link-convite`)).json()).url;
    expect((await request("POST", `${entry}/solicitacoes`, undefined, "outro")).status).toBe(201);
    const invitation = await request("POST", `${path}/convites`, { username: "outro" });
    expect(invitation.status).toBe(409);
    expect(await invitation.json()).toMatchObject({ code: "JOIN_REQUEST_PENDING" });
    expect((await (await request("GET", `${path}/convites`)).json()).convites).toEqual([]);
    expect((await (await request("GET", "/notifications", undefined, "outro")).json()).notifications).toEqual([]);
    expect((await request("PATCH", `${path}/solicitacoes/outro`, { decision: "approve" })).status).toBe(200);
  });

  test("bloqueia pedido de quem já tem convite pendente, sem notificar o mestre", async () => {
    const { request, create } = setup();
    const { id } = await create({ ...draft, visibility: "public", schedule, recruitmentOpen: true });
    const path = `/mesas/${id}`;
    expect((await request("POST", `${path}/convites`, { username: "outro" })).status).toBe(201);
    const join = await request("POST", `${path}/solicitacoes`, undefined, "outro");
    expect(join.status).toBe(409);
    expect(await join.json()).toMatchObject({ code: "INVITE_PENDING" });
    expect((await (await request("GET", `${path}/solicitacoes`)).json()).solicitacoes).toEqual([]);
    expect((await (await request("GET", "/notifications")).json()).notifications).toEqual([]);
    expect((await request("PATCH", `${path}/convites/me`, { decision: "accept" }, "outro")).status).toBe(200);
  });

  test.each(["invite", "request"])("resolve duplicatas antigas com uma única entrada (%s)", async (via) => {
    const { request, create, docs } = setup();
    const { id } = await create({ ...draft, visibility: "public", schedule, recruitmentOpen: true });
    const path = `/mesas/${id}`;
    expect((await request("POST", `${path}/solicitacoes`, undefined, "outro")).status).toBe(201);
    docs.set(`mesas/${id}/invites/outro`, {
      uid: "outro", username: "outro", status: "pending", createdAt: new Date().toISOString(), decidedAt: null,
    });
    const approve = () => request("PATCH", `${path}/solicitacoes/outro`, { decision: "approve" });
    const accept = () => request("PATCH", `${path}/convites/me`, { decision: "accept" }, "outro");
    expect((await (via === "invite" ? accept() : approve())).status).toBe(200);
    expect((await (via === "invite" ? approve() : accept())).status).toBe(409);
    expect((await (await request("GET", `${path}/solicitacoes`)).json()).solicitacoes).toEqual([]);
    expect((await (await request("GET", `${path}/convites`)).json()).convites).toEqual([]);
    expect((await (await request("GET", "/mesas?role=player", undefined, "outro")).json()).mesas).toMatchObject([{ id }]);
  });

  test("falhar ao criar a notificação de aprovação mantém o pedido pendente e a mesa protegida", async () => {
    const { request, create, setNotificationFailure } = setup();
    const { id } = await create({ ...draft, visibility: "public", schedule, recruitmentOpen: true });
    const path = `/mesas/${id}`;
    expect((await request("POST", `${path}/solicitacoes`, undefined, "outro")).status).toBe(201);
    setNotificationFailure(true);
    expect((await request("PATCH", `${path}/solicitacoes/outro`, { decision: "approve" })).status).toBe(500);
    expect((await request("GET", path, undefined, "outro")).status).toBe(404);
    expect((await (await request("GET", `${path}/solicitacoes`)).json()).solicitacoes).toMatchObject([{ uid: "outro", status: "pending" }]);
    setNotificationFailure(false);
    expect((await request("PATCH", `${path}/solicitacoes/outro`, { decision: "approve" })).status).toBe(200);
  });
  test("sobe a capa no S3 e grava a URL no registro durante a criação", async () => {
    const { request, docs, objects, seedPlayers } = setupR2();
    const created = await request("POST", "/mesas", mesaForm(new Blob([png], { type: "image/png" })));
    const table = await created.json();
    expect({ status: created.status, code: table.code }).toEqual({ status: 201, code: undefined });
    const path = `/mesas/${table.id}/cover`;
    expect(table.coverImageUrl).toBe(path);
    expect(table).not.toHaveProperty("coverImage");
    expect(docs.get(`mesas/${table.id}`)).toMatchObject({ coverImageUrl: path });
    expect(objects.size).toBe(1);
    expect([...objects.values()][0].type).toBe("image/png");

    const image = await request("GET", path);
    expect(image.status).toBe(200);
    expect(image.headers.get("content-type")).toBe("image/png");
    expect(image.headers.get("cache-control")).toBe("no-store");
    expect(new Uint8Array(await image.arrayBuffer())).toEqual(png);
    expect((await request("GET", path, undefined, "outro")).status).toBe(404);
    expect((await request("GET", path, undefined, null)).status).toBe(401);
    seedPlayers(table.id, ["menor"]);
    expect((await request("GET", path, undefined, "menor")).status).toBe(404);

    const { mesas } = await (await request("GET")).json();
    expect(mesas[0].coverImageUrl).toBe(path);
    expect(mesas[0]).not.toHaveProperty("coverImage");
  });

  test("cria com multipart sem capa e sem R2", async () => {
    const { request } = setup();
    const response = await request("POST", "/mesas", mesaForm());
    const table = await response.json();
    expect({ status: response.status, code: table.code }).toEqual({ status: 201, code: undefined });
    expect(table.coverImageUrl).toBeNull();
    expect((await request("GET", `/mesas/${table.id}/cover`)).status).toBe(404);
  });

  test("recusa anexos que não são imagens permitidas ou excedem 5 MiB antes de persistir", async () => {
    const { request, objects } = setupR2();
    const spoofed = await request("POST", "/mesas", mesaForm(new Blob(["<svg></svg>"], { type: "image/png" })));
    expect(spoofed.status).toBe(400);
    const oversized = await request("POST", "/mesas", mesaForm(new Blob([new Uint8Array(5 * 1024 * 1024 + 1)], { type: "image/png" })));
    expect(oversized.status).toBe(413);
    expect(objects.size).toBe(0);
    expect(await (await request("GET")).json()).toMatchObject({ mesas: [] });
  });

  test("falha no upload deixa a mesa sem criação", async () => {
    const { request } = setupR2({ failUpload: true });
    const response = await request("POST", "/mesas", mesaForm(new Blob([png], { type: "image/png" })));
    expect(response.status).toBe(503);
    expect(await response.json()).toMatchObject({ code: "COVER_STORAGE_UNAVAILABLE" });
    expect(await (await request("GET")).json()).toMatchObject({ mesas: [] });
  });

  test("remove a capa cujo registro de mesa falhou no Firestore", async () => {
    const { request, setCreateFailure, objects } = setupR2();
    setCreateFailure("before-write");
    const response = await request("POST", "/mesas", mesaForm(new Blob([png], { type: "image/png" })));
    expect(response.status).toBe(500);
    expect(objects.size).toBe(0);
  });

  test("preserva a capa se o Firestore gravou a mesa antes de perder a resposta", async () => {
    const { request, setCreateFailure } = setupR2();
    setCreateFailure("after-write");
    const response = await request("POST", "/mesas", mesaForm(new Blob([png], { type: "image/png" })));
    expect(response.status).toBe(201);
    const table = await response.json();
    expect((await request("GET", table.coverImageUrl)).status).toBe(200);
  });

  test("permite carregar a capa de uma mesa quando o jogador elegível tem vínculo ativo", async () => {
    const { request, seedPlayers } = setupR2();
    const response = await request("POST", "/mesas", mesaForm(new Blob([png], { type: "image/png" }), { ...draft, adultsOnly: false }));
    expect(response.status).toBe(201);
    const table = await response.json();
    seedPlayers(table.id, ["menor"]);
    expect((await request("GET", table.coverImageUrl, undefined, "menor")).status).toBe(200);
  });

  test("recusa uma capa sem configuração do R2 e permite criar a mesa sem arquivo", async () => {
    const { request, create } = setup();
    const response = await request("POST", "/mesas", mesaForm(new Blob([png], { type: "image/png" })));
    expect(response.status).toBe(503);
    expect(await response.json()).toMatchObject({ code: "COVER_STORAGE_UNAVAILABLE" });
    expect((await create()).coverImageUrl).toBeNull();
  });
  test("cria uma mesa com o jogador autenticado como mestre e recupera a configuração gravada", async () => {
    const { request, create } = setup();
    const table = await create();
    expect(typeof table.id).toBe("string");
    expect(table).toMatchObject({
      masterUid: "mestre", name: "A Fortaleza", visibility: "private",
      recruitmentOpen: false, adultsOnly: true, usesAi: false, contentWarning: "Gore", schedule: null,
      system: { ...system, revision: 1, archivedFields: [] },
    });
    const response = await request("GET", `/mesas/${table.id}`);
    expect({ status: response.status, body: await response.clone().json() }).toEqual({ status: 200, body: table });
    expect(response.headers.get("cache-control")).toBe("no-store");
  });

  test("exige token e cadastro concluído", async () => {
    const { request } = setup();
    expect((await request("POST", "/mesas", draft, null)).status).toBe(401);
    const response = await request("POST", "/mesas", draft, "sem-perfil");
    expect(response.status).toBe(403);
    expect(await response.json()).toMatchObject({ code: "ONBOARDING_REQUIRED" });
  });

  test("recusa atribuir o papel de mestre pelo payload", async () => {
    const { request } = setup();
    expect((await request("POST", "/mesas", { ...draft, masterUid: "outro" })).status).toBe(400);
  });

  test.each([
    { ...draft, visibility: "public" },
    { ...draft, visibility: "public", schedule: { ...schedule, timeZone: "Horario/Inexistente" } },
    { ...draft, recruitmentOpen: true },
  ])("recusa uma configuração de agenda ou recrutamento inválida", async (body) => {
    const { request } = setup();
    expect((await request("POST", "/mesas", body)).status).toBe(400);
  });

  test("pagina as mesas do mestre e exclui mesas sem vínculo com a conta", async () => {
    const { request, create } = setup();
    const first = await create();
    await create(draft, "outro");
    const last = await create({ ...draft, name: "Outra mesa" });
    const response = await request("GET", "/mesas?limit=1");
    expect(response.status).toBe(200);
    const page = await response.json();
    expect(page).toMatchObject({ mesas: [{ id: first.id }], nextCursor: first.id });
    const next = await request("GET", `/mesas?limit=1&cursor=${page.nextCursor}`);
    expect(await next.json()).toMatchObject({ mesas: [{ id: last.id }], nextCursor: null });
    const forbidden = await request("GET", `/mesas/${first.id}`, undefined, "outro");
    expect(forbidden.status).toBe(404);
  });

  test("filtra pelo nome exato do sistema, visibilidade e opções antes de paginar", async () => {
    const { request, create } = setup();
    const publicTable = { ...draft, visibility: "public", schedule, recruitmentOpen: true };
    await create({ ...publicTable, system: { ...system, name: "Outro sistema" } });
    await create(draft);
    await create({ ...publicTable, usesAi: true });
    const first = await create(publicTable);
    await create({ ...publicTable, recruitmentOpen: false });
    const last = await create(publicTable);
    const filters = "/mesas?system=Meu+sistema&visibility=public&usesAi=false&adultsOnly=true&recruitmentOpen=true&limit=1";
    const response = await request("GET", filters);
    expect(response.status).toBe(200);
    const page = await response.json();
    expect(page).toMatchObject({ mesas: [{ id: first.id, systemName: "Meu sistema", role: "master" }], nextCursor: first.id });
    const next = await request("GET", `${filters}&cursor=${page.nextCursor}`);
    expect(await next.json()).toMatchObject({ mesas: [{ id: last.id, role: "master" }], nextCursor: null });
  });

  test("lista os dois papéis e permite filtrar entre eles sem expor os jogadores", async () => {
    const { request, create, seedPlayers } = setup();
    const owned = await create();
    const joined = await create(draft, "outro");
    await create({ ...draft, visibility: "public", schedule }, "outro");
    seedPlayers(joined.id, ["mestre", "menor"]);

    const all = await (await request("GET", "/mesas?limit=1")).json();
    expect(all).toMatchObject({ mesas: [{ id: owned.id, role: "master" }], nextCursor: owned.id });
    const next = await (await request("GET", `/mesas?limit=1&cursor=${all.nextCursor}`)).json();
    expect(next).toMatchObject({ mesas: [{ id: joined.id, role: "player" }], nextCursor: null });

    const players = await (await request("GET", "/mesas?role=player&system=Meu+sistema")).json();
    expect(players).toMatchObject({ mesas: [{ id: joined.id, role: "player" }], nextCursor: null });
    expect(players.mesas[0]).not.toHaveProperty("playerUids");
    expect(players.mesas[0]).not.toHaveProperty("system");
    const masters = await (await request("GET", "/mesas?role=master")).json();
    expect(masters).toMatchObject({ mesas: [{ id: owned.id, role: "master" }], nextCursor: null });
    const ownerView = await (await request("GET", `/mesas/${joined.id}`, undefined, "outro")).json();
    expect(ownerView).not.toHaveProperty("playerUids");
  });

  test("oculta mesas somente 18+ de participantes menores ou sem nascimento declarado", async () => {
    const { request, create, seedPlayers } = setup();
    const adults = await create();
    const open = await create({ ...draft, adultsOnly: false });
    seedPlayers(adults.id, ["menor", "sem-data"]);
    seedPlayers(open.id, ["menor", "sem-data"]);

    for (const uid of ["menor", "sem-data"]) {
      const visible = await request("GET", "/mesas?role=player", undefined, uid);
      expect(visible.status).toBe(200);
      expect(await visible.json()).toMatchObject({ mesas: [{ id: open.id, role: "player" }], nextCursor: null });
      const filtered = await request("GET", "/mesas?role=player&adultsOnly=true", undefined, uid);
      expect(await filtered.json()).toEqual({ mesas: [], nextCursor: null });
    }
  });

  test.each([
    "role=admin", "role=master&role=player", "visibility=maybe", "usesAi=yes", "adultsOnly=", "recruitmentOpen=0", "system=+",
  ])("rejeita um filtro inválido (%s)", async (query) => {
    const { request } = setup();
    expect((await request("GET", `/mesas?${query}`)).status).toBe(400);
  });

  test("abre inscrições com agenda e encerra o recrutamento público ao tornar a mesa privada", async () => {
    const { request, create } = setup();
    const table = await create();
    const path = `/mesas/${table.id}`;
    const opened = await request("PATCH", path, { visibility: "public", schedule, recruitmentOpen: true });
    expect(opened.status).toBe(200);
    expect(await opened.json()).toMatchObject({ visibility: "public", schedule, recruitmentOpen: true });
    const closed = await request("PATCH", path, { visibility: "private", contentWarning: "Terror" });
    expect(closed.status).toBe(200);
    expect(await (await request("GET", path)).json()).toMatchObject({
      visibility: "private", schedule, recruitmentOpen: false, contentWarning: "Terror", adultsOnly: true,
    });
  });

  test("valida o estado resultante da edição sem gravar alterações inválidas", async () => {
    const { request, create } = setup();
    const table = await create({ ...draft, visibility: "public", schedule });
    const path = `/mesas/${table.id}`;
    const response = await request("PATCH", path, { schedule: null });
    expect(response.status).toBe(400);
    expect(await (await request("GET", path)).json()).toEqual(table);
  });

  test("outro usuário fica sem acesso à edição das configurações ou do sistema", async () => {
    const { request, create } = setup();
    const table = await create();
    const path = `/mesas/${table.id}`;
    for (const response of [
      await request("PATCH", path, { name: "Outra" }, "outro"),
      await request("PUT", `${path}/sistema`, { ...system, revision: 1 }, "outro"),
    ]) {
      expect(response.status).toBe(404);
      expect(await response.json()).toMatchObject({ code: "MESA_NOT_FOUND" });
    }
    expect(await (await request("GET", path)).json()).toEqual(table);
  });

  test("evolui os campos por ID e arquiva os removidos dentro da mesa editada", async () => {
    const { request, create } = setup();
    const table = await create();
    const otherTable = await create();
    const edited = { ...system, sections: [{ id: "recursos", name: "Condição", fields: [
      system.sections[0].fields[1], { ...system.sections[0].fields[0], name: "Vitalidade" },
      { id: "sanidade", name: "Sanidade", type: "number", quickAdjust: {} },
    ] }] };
    const path = `/mesas/${table.id}`;
    const response = await request("PUT", `${path}/sistema`, { ...edited, revision: 1 });
    expect(response.status).toBe(200);
    const result = await (await request("GET", path)).json();
    expect(result.system).toEqual({ ...edited, revision: 2, archivedFields: [{ id: "notas", name: "Notas", type: "text" }] });
    expect(await (await request("GET", `/mesas/${otherTable.id}`)).json()).toEqual(otherTable);

    const restore = await request("PUT", `${path}/sistema`, { ...system, revision: 2 });
    expect(restore.status).toBe(409);
    expect(await restore.json()).toMatchObject({ code: "SYSTEM_MIGRATION_REQUIRED" });
  });

  test("recusa mudar o tipo de um campo conservando seu identificador", async () => {
    const { request, create } = setup();
    const table = await create();
    const changed = { ...system, sections: [{ id: "recursos", name: "Recursos", fields: [
      { id: "pv", name: "PV", type: "text" },
    ] }] };
    const response = await request("PUT", `/mesas/${table.id}/sistema`, { ...changed, revision: 1 });
    expect(response.status).toBe(409);
    expect(await response.json()).toMatchObject({ code: "SYSTEM_MIGRATION_REQUIRED" });
    expect(await (await request("GET", `/mesas/${table.id}`)).json()).toEqual(table);
  });

  test("uma edição concorrente com revisão desatualizada não substitui a configuração", async () => {
    const { request, create } = setup();
    const table = await create();
    const path = `/mesas/${table.id}`;
    const results = await Promise.all([
      request("PUT", `${path}/sistema`, { ...system, name: "Versão A", revision: 1 }),
      request("PUT", `${path}/sistema`, { ...system, name: "Versão B", revision: 1 }),
    ]);
    expect(results.map(({ status }) => status).sort()).toEqual([200, 409]);
    const accepted = await results.find(({ status }) => status === 200)!.json();
    const rejected = await results.find(({ status }) => status === 409)!.json();
    expect(rejected).toMatchObject({ code: "SYSTEM_REVISION_CONFLICT" });
    const persisted = await (await request("GET", path)).json();
    expect(persisted.system.name).toBe(accepted.system.name);
    expect(persisted.system.revision).toBe(2);
  });

  test.each([
    [{ id: "pv", name: "PV", type: "number", quickAdjust: { maximumFieldId: "pv" } }],
    [{ id: "pv", name: "PV", type: "number", quickAdjust: { maximumFieldId: "ausente" } }],
    [{ id: "pv", name: "PV", type: "text", quickAdjust: {} }],
    [{ id: "pv", name: "PV", type: "number" }, { id: "pv", name: "Outro PV", type: "number" }],
  ].map((fields) => ({ fields })))("recusa campos conflitantes ou ajustes rápidos inválidos", async ({ fields }) => {
    const { request, create } = setup();
    const table = await create();
    const response = await request("PUT", `/mesas/${table.id}/sistema`, {
      name: "Meu sistema", revision: 1, sections: [{ id: "recursos", name: "Recursos", fields }],
    });
    expect(response.status).toBe(400);
  });
});
