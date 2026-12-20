import { describe, expect, mock, test } from "bun:test";
import type { DecodedIdToken } from "firebase-admin/auth";
import type { Firestore } from "firebase-admin/firestore";
import { authController } from "./auth.controller";
import { AuthService } from "./auth.service";

type Document = Record<string, unknown>;

function setup() {
  const documents = new Map<string, Document>();
  let pending = Promise.resolve();
  let failWrite = false;
  const snapshot = (path: string) => ({
    exists: documents.has(path),
    data: () => documents.get(path),
  });
  const firestore = {
    collection: (collection: string) => ({
      doc: (id: string) => {
        const path = `${collection}/${id}`;
        return { path, get: async () => snapshot(path) };
      },
    }),
    runTransaction: async (callback: (transaction: unknown) => Promise<unknown>) => {
      const previous = pending;
      let release!: () => void;
      pending = new Promise<void>((resolve) => { release = resolve; });
      await previous;
      try {
        const writes = new Map<string, Document>();
        const result = await callback({
          get: async (ref: { path: string }) => snapshot(ref.path),
          create: (ref: { path: string }, data: Document) => {
            if (documents.has(ref.path)) throw new Error("Document exists");
            writes.set(ref.path, data);
          },
          update: (ref: { path: string }, data: Document) => {
            if (!documents.has(ref.path)) throw new Error("Document does not exist");
            writes.set(ref.path, { ...documents.get(ref.path), ...data });
          },
        });
        if (failWrite) throw new Error("Firestore unavailable");
        for (const [path, data] of writes) documents.set(path, data);
        return result;
      } finally {
        release();
      }
    },
  };
  const verifyIdToken = mock(async (token: string, _checkRevoked?: boolean): Promise<DecodedIdToken> => {
    if (token.startsWith("auth/")) throw { code: token };
    if (token === "outage") throw new Error("Firebase unavailable");
    return {
      uid: token,
      sub: token,
      aud: "test-project",
      iss: "https://securetoken.google.com/test-project",
      auth_time: 1000,
      iat: 1000,
      exp: 4600,
      email: token === "no-email" ? undefined : `${token}@example.com`,
      name: token === "google" ? "Nome do Google" : undefined,
      email_verified: token === "google",
      firebase: { identities: {}, sign_in_provider: token === "anonymous" ? "anonymous" : token === "google" ? "google.com" : "password" },
    };
  });
  const app = authController(new AuthService({ verifyIdToken }, firestore as unknown as Firestore));
  const request = (path: string, token: string | null = "password", data?: unknown, method = data === undefined ? "GET" : "POST") => app.handle(new Request(`http://localhost/auth/${path}`, {
    method,
    headers: {
      ...(token === null ? {} : { authorization: `Bearer ${token}` }),
      ...(data === undefined ? {} : { "content-type": "application/json" }),
    },
    ...(data === undefined ? {} : { body: JSON.stringify(data) }),
  }));
  return { request, app, documents, verifyIdToken, setFailWrite: (value: boolean) => { failWrite = value; } };
}

const onboarding = { displayName: "  Luísa 🌈  ", username: "  LUI_SA  ", birthDate: "2012-02-29" };

describe("Autenticação", () => {
  test.each(["password", "google"])("identifica conta %s sem perfil e exige onboarding", async (token) => {
    const { request, verifyIdToken } = setup();
    const response = await request("session", token);
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(await response.json()).toEqual({
      identity: {
        uid: token,
        email: `${token}@example.com`,
        emailVerified: token === "google",
        provider: token === "google" ? "google.com" : "password",
        suggestedDisplayName: token === "google" ? "Nome do Google" : null,
      },
      onboardingRequired: true,
      profile: null,
    });
    expect(verifyIdToken).toHaveBeenCalledWith(token, true);
  });

  test.each([null, "auth/invalid-id-token", "auth/id-token-expired", "auth/id-token-revoked", "auth/user-disabled", "auth/user-not-found"])("rejeita sessão inválida (%s)", async (token) => {
    const { request, documents } = setup();
    expect((await request("session", token)).status).toBe(401);
    expect((await request("onboarding", token, onboarding)).status).toBe(401);
    expect(documents.size).toBe(0);
  });

  test("rejeita cabeçalho sem Bearer", async () => {
    const { app, verifyIdToken } = setup();
    const response = await app.handle(new Request("http://localhost/auth/session", { headers: { authorization: "Basic token" } }));
    expect(response.status).toBe(401);
    expect(verifyIdToken).not.toHaveBeenCalled();
  });

  test.each(["anonymous", "no-email"])("rejeita identidade não suportada (%s)", async (token) => {
    const { request } = setup();
    expect((await request("session", token)).status).toBe(403);
    expect((await request("onboarding", token, onboarding)).status).toBe(403);
  });

  test("oculta detalhes de falhas internas do Firebase", async () => {
    const { request } = setup();
    const response = await request("session", "outage");
    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ code: "INTERNAL_ERROR", message: "Não foi possível concluir a solicitação." });
  });
});

describe("Onboarding", () => {
  test.each(["password", "google"])("cria e recupera perfil %s", async (token) => {
    const { request, documents } = setup();
    const response = await request("onboarding", token, onboarding);
    expect(response.status).toBe(201);
    const body = await response.json();
    expect(body.onboardingRequired).toBe(false);
    expect(body.profile).toEqual({ uid: token, displayName: "Luísa 🌈", username: "lui_sa", birthDate: "2012-02-29", pronouns: null });
    expect(documents.get("usernames/lui_sa")).toEqual({ uid: token });
    expect(await (await request("session", token)).json()).toEqual(body);
    expect((await (await request("session", "another")).json()).profile).toBeNull();
  });

  test.each([
    { displayName: "   " },
    { username: "@user" },
    { username: "ab" },
    { username: "../../user" },
    { username: "__reserved__" },
    { username: "x".repeat(33) },
    { birthDate: "2023-02-29" },
    { birthDate: "0000-01-01" },
    { birthDate: "2999-12-31" },
    { uid: "another" },
    { email: "another@example.com" },
    { password: "secret" },
    { pronouns: "invalid" },
  ])("rejeita dados inválidos: %j", async (invalid) => {
    const { request, documents } = setup();
    expect((await request("onboarding", "password", { ...onboarding, ...invalid })).status).toBe(400);
    expect(documents.size).toBe(0);
  });

  test("rejeita campos ausentes", async () => {
    const { request } = setup();
    expect((await request("onboarding", "google", {})).status).toBe(400);
  });

  test("rejeita JSON malformado", async () => {
    const { app, documents } = setup();
    const response = await app.handle(new Request("http://localhost/auth/onboarding", {
      method: "POST",
      headers: { authorization: "Bearer google", "content-type": "application/json" },
      body: "{",
    }));
    expect(response.status).toBe(400);
    expect(documents.size).toBe(0);
  });

  test("reserva username de forma única mesmo com requisições concorrentes", async () => {
    const { request, documents } = setup();
    const responses = await Promise.all([
      request("onboarding", "password", onboarding),
      request("onboarding", "google", { ...onboarding, username: "lui_sa" }),
    ]);
    expect(responses.map((response) => response.status).sort()).toEqual([201, 409]);
    const rejected = responses.find((response) => response.status === 409)!;
    expect((await rejected.json()).code).toBe("USERNAME_TAKEN");
    expect(documents.size).toBe(2);
    const owner = documents.get("usernames/lui_sa")?.uid;
    expect(documents.has(`users/${owner}`)).toBe(true);
  });

  test("permite repetir o mesmo cadastro sem criar outro perfil", async () => {
    const { request, documents } = setup();
    expect((await request("onboarding", "google", onboarding)).status).toBe(201);
    expect((await request("onboarding", "google", onboarding)).status).toBe(200);
    const response = await request("onboarding", "google", { ...onboarding, username: "another" });
    expect(response.status).toBe(409);
    expect((await response.json()).code).toBe("ONBOARDING_COMPLETED");
    expect(documents.size).toBe(2);
  });

  test("permite tentar novamente depois de falha na transação", async () => {
    const { request, documents, setFailWrite } = setup();
    setFailWrite(true);
    expect((await request("onboarding", "google", onboarding)).status).toBe(500);
    expect(documents.size).toBe(0);
    setFailWrite(false);
    expect((await request("onboarding", "google", onboarding)).status).toBe(201);
    expect(documents.size).toBe(2);
  });
});

describe("Pronomes", () => {
  test.each(["ele/dele", "ela/dela", "elu/delu", "qualquer", null])("aceita preferência opcional %s no cadastro", async (pronouns) => {
    const { request, documents } = setup();
    const input = { ...onboarding, pronouns };
    const response = await request("onboarding", "google", input);
    expect(response.status).toBe(201);
    expect((await response.json()).profile.pronouns).toBe(pronouns);
    expect(documents.get("users/google")?.pronouns).toBe(pronouns);
    expect((await (await request("session", "google")).json()).profile.pronouns).toBe(pronouns);
    expect((await request("onboarding", "google", input)).status).toBe(200);
  });

  test("mantém compatibilidade com perfis anteriores sem pronomes", async () => {
    const { request, documents } = setup();
    documents.set("users/password", { uid: "password", displayName: "Luísa 🌈", username: "lui_sa", birthDate: "2012-02-29" });
    expect((await (await request("session")).json()).profile.pronouns).toBeNull();
    expect((await request("onboarding", "password", onboarding)).status).toBe(200);
    expect((await request("profile/pronouns", "password", { pronouns: "elu/delu" }, "PATCH")).status).toBe(200);
    expect(documents.get("users/password")?.pronouns).toBe("elu/delu");
  });

  test("permite alterar e remover a preferência sem modificar os outros dados", async () => {
    const { request, documents } = setup();
    await request("onboarding", "password", { ...onboarding, pronouns: "ela/dela" });
    const original = documents.get("users/password");
    const response = await request("profile/pronouns", "password", { pronouns: "elu/delu" }, "PATCH");
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ pronouns: "elu/delu" });
    expect(documents.get("users/password")).toEqual({ ...original, pronouns: "elu/delu" });
    expect((await request("profile/pronouns", "password", { pronouns: null }, "PATCH")).status).toBe(200);
    expect(documents.get("users/password")).toEqual({ ...original, pronouns: null });
  });

  test("protege a alteração contra usuários não autenticados ou sem perfil", async () => {
    const { request, documents } = setup();
    await request("onboarding", "password", { ...onboarding, pronouns: "ele/dele" });
    expect((await request("profile/pronouns", null, { pronouns: null }, "PATCH")).status).toBe(401);
    expect((await request("profile/pronouns", "google", { pronouns: null }, "PATCH")).status).toBe(409);
    expect((await request("profile/pronouns", "google", { uid: "password", pronouns: null }, "PATCH")).status).toBe(400);
    expect(documents.get("users/password")?.pronouns).toBe("ele/dele");
  });

  test.each([{}, { pronouns: "invalid" }, { pronouns: null, displayName: "Outro nome" }])("rejeita alteração inválida %j", async (input) => {
    const { request, documents } = setup();
    await request("onboarding", "password", { ...onboarding, pronouns: "ele/dele" });
    expect((await request("profile/pronouns", "password", input, "PATCH")).status).toBe(400);
    expect(documents.get("users/password")?.pronouns).toBe("ele/dele");
  });
});
