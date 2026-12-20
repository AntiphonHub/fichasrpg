import { describe, expect, mock, test } from "bun:test";
import type { Auth, UserRecord } from "firebase-admin/auth";
import type { Firestore } from "firebase-admin/firestore";
import { passwordRecoveryController } from "./password-recovery.controller";
import { ResendRecoveryEmailSender } from "./password-recovery.email";
import { PasswordRecoveryService } from "./password-recovery.service";

type Document = Record<string, unknown>;
const email = "pessoa@example.com";
const password = "new-password-123";
const secret = "test-secret-not-for-use-outside-tests";

function setup() {
  const documents = new Map<string, Document>();
  let pending = Promise.resolve();
  let now = 1_800_000_000_000;
  let accountEmail = email;
  let senderFails = false;
  let updateFails = false;
  const user = (provider = "password", disabled = false) =>
    ({
      uid: "uid-password",
      email: accountEmail,
      disabled,
      providerData: [{ providerId: provider }],
    }) as UserRecord;
  const getUserByEmail = mock(async (address: string) => {
    if (address === email) return user();
    if (address === "google@example.com")
      return { ...user("google.com"), email: address } as UserRecord;
    if (address === "disabled@example.com")
      return { ...user("password", true), email: address } as UserRecord;
    throw { code: "auth/user-not-found" };
  });
  const getUser = mock(async () => user());
  const updateUser = mock(
    async (_uid: string, _data: { password?: string }) => {
      if (updateFails) throw new Error("Firebase unavailable");
      return user();
    },
  );
  const sender = {
    sendCode: mock(async (_email: string, _code: string, _id: string) => {
      if (senderFails) throw new Error("Resend unavailable");
    }),
  };
  const firestore = {
    collection: (name: string) => ({
      doc: (id: string) => ({ path: `${name}/${id}` }),
    }),
    runTransaction: async (
      callback: (transaction: unknown) => Promise<unknown>,
    ) => {
      const previous = pending;
      let release!: () => void;
      pending = new Promise<void>((resolve) => {
        release = resolve;
      });
      await previous;
      try {
        const writes = new Map<string, Document>();
        const result = await callback({
          get: async (ref: { path: string }) => ({
            data: () => documents.get(ref.path),
          }),
          set: (ref: { path: string }, data: Document) =>
            writes.set(ref.path, data),
          update: (ref: { path: string }, data: Document) => {
            if (!documents.has(ref.path)) throw new Error("Missing document");
            writes.set(ref.path, { ...documents.get(ref.path), ...data });
          },
        });
        for (const [path, data] of writes) documents.set(path, data);
        return result;
      } finally {
        release();
      }
    },
  };
  const auth = { getUserByEmail, getUser, updateUser } as unknown as Pick<
    Auth,
    "getUserByEmail" | "getUser" | "updateUser"
  >;
  const service = new PasswordRecoveryService(
    auth,
    firestore as unknown as Firestore,
    sender,
    secret,
    () => now,
    async () => {},
  );
  const app = passwordRecoveryController(service);
  const request = (path: string, data: unknown) =>
    app.handle(
      new Request(`http://localhost/auth/password-recovery/${path}`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(data),
      }),
    );
  const start = async (address = email) => {
    const response = await request("request", { email: address });
    expect(response.status).toBe(202);
    const data = (await response.json()) as {
      requestId: string;
      expiresIn: number;
      resendAfter: number;
    };
    const calls = sender.sendCode.mock.calls;
    return { ...data, code: calls[calls.length - 1]?.[1] ?? "000000" };
  };
  const verify = async (requestId: string, code: string, address = email) => {
    const response = await request("verify", {
      email: address,
      requestId,
      code,
    });
    expect(response.status).toBe(200);
    return (await response.json()) as { resetToken: string; expiresIn: number };
  };
  return {
    request,
    start,
    verify,
    sender,
    updateUser,
    documents,
    service,
    getUserByEmail,
    advance: (ms: number) => {
      now += ms;
    },
    changeEmail: (value: string) => {
      accountEmail = value;
    },
    failSender: () => {
      senderFails = true;
    },
    failUpdate: () => {
      updateFails = true;
    },
  };
}

describe("Recuperação de senha via OTP", () => {
  test("envia seis dígitos, valida uma vez e altera a senha somente com a autorização de reset", async () => {
    const { start, verify, request, sender, updateUser, documents } = setup();
    const { requestId, code, expiresIn, resendAfter } = await start(
      " Pessoa@Example.com ",
    );
    expect(code).toMatch(/^\d{6}$/);
    expect(expiresIn).toBe(600);
    expect(resendAfter).toBe(60);
    expect(sender.sendCode).toHaveBeenCalledWith(email, code, requestId);
    expect(
      [...documents.values()].some((doc) => Object.values(doc).includes(code)),
    ).toBe(false);
    const { resetToken, expiresIn: resetExpiry } = await verify(
      requestId,
      code,
    );
    expect(resetToken).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(resetExpiry).toBe(300);
    expect(
      [...documents.values()].some((doc) =>
        Object.values(doc).includes(resetToken),
      ),
    ).toBe(false);
    expect((await request("verify", { email, requestId, code })).status).toBe(
      400,
    );
    expect(
      (
        await request("reset", {
          email,
          requestId,
          resetToken: "A".repeat(43),
          password,
        })
      ).status,
    ).toBe(400);
    expect(updateUser).not.toHaveBeenCalled();
    const response = await request("reset", {
      email,
      requestId,
      resetToken,
      password,
    });
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(updateUser).toHaveBeenCalledWith("uid-password", { password });
    expect(
      (await request("reset", { email, requestId, resetToken, password }))
        .status,
    ).toBe(400);
    expect(updateUser).toHaveBeenCalledTimes(1);
  });

  test.each([
    "unknown@example.com",
    "google@example.com",
    "disabled@example.com",
  ])("responde genericamente sem enviar código para %s", async (address) => {
    const { request, sender, updateUser } = setup();
    const response = await request("request", { email: address });
    expect(response.status).toBe(202);
    const body = await response.json();
    expect(Object.keys(body).sort()).toEqual([
      "expiresIn",
      "requestId",
      "resendAfter",
    ]);
    expect(sender.sendCode).not.toHaveBeenCalled();
    expect(
      (
        await request("verify", {
          email: address,
          requestId: body.requestId,
          code: "123456",
        })
      ).status,
    ).toBe(400);
    expect(updateUser).not.toHaveBeenCalled();
  });

  test("invalida o OTP após cinco tentativas incorretas", async () => {
    const { start, request } = setup();
    const { requestId, code } = await start();
    const wrong = code === "000000" ? "000001" : "000000";
    for (let attempt = 0; attempt < 5; attempt++) {
      expect(
        (await request("verify", { email, requestId, code: wrong })).status,
      ).toBe(400);
    }
    expect((await request("verify", { email, requestId, code })).status).toBe(
      400,
    );
  });

  test("rejeita OTP expirado e autorização expirada", async () => {
    const { start, request, verify, advance, updateUser } = setup();
    const first = await start();
    advance(600_000);
    expect(
      (
        await request("verify", {
          email,
          requestId: first.requestId,
          code: first.code,
        })
      ).status,
    ).toBe(400);
    const second = await start();
    const { resetToken } = await verify(second.requestId, second.code);
    advance(300_000);
    expect(
      (
        await request("reset", {
          email,
          requestId: second.requestId,
          resetToken,
          password,
        })
      ).status,
    ).toBe(400);
    expect(updateUser).not.toHaveBeenCalled();
  });

  test("limita reenvios e invalida o desafio anterior ao enviar outro", async () => {
    const { start, request, verify, advance, sender } = setup();
    const first = await start();
    expect((await request("request", { email })).status).toBe(429);
    expect(sender.sendCode).toHaveBeenCalledTimes(1);
    advance(60_000);
    const second = await start();
    expect(second.requestId).not.toBe(first.requestId);
    expect(
      (
        await request("verify", {
          email,
          requestId: first.requestId,
          code: first.code,
        })
      ).status,
    ).toBe(400);
    await verify(second.requestId, second.code);
    advance(60_000);
    expect((await request("request", { email })).status).toBe(429);
  });

  test("limita cinco envios por hora por email, inclusive sem conta", async () => {
    const { start, request, advance } = setup();
    for (let i = 0; i < 5; i++) {
      await start("unknown@example.com");
      advance(60_000);
    }
    expect(
      (await request("request", { email: "unknown@example.com" })).status,
    ).toBe(429);
    advance(3_600_000);
    await start("unknown@example.com");
  });

  test("limita pedidos por IP mesmo com emails diferentes", async () => {
    const { service, getUserByEmail } = setup();
    for (let i = 0; i < 20; i++)
      await service.requestCode(`unknown${i}@example.com`, "127.0.0.1");
    await expect(
      service.requestCode("last@example.com", "127.0.0.1"),
    ).rejects.toMatchObject({ status: 429 });
    expect(getUserByEmail).toHaveBeenCalledTimes(20);
  });

  test("pedidos simultâneos enviam apenas um email", async () => {
    const { request, sender } = setup();
    const responses = await Promise.all([
      request("request", { email }),
      request("request", { email }),
    ]);
    expect(responses.map((response) => response.status).sort()).toEqual([
      202, 429,
    ]);
    expect(sender.sendCode).toHaveBeenCalledTimes(1);
  });

  test("verificações simultâneas emitem apenas uma autorização", async () => {
    const { start, request } = setup();
    const { requestId, code } = await start();
    const responses = await Promise.all([
      request("verify", { email, requestId, code }),
      request("verify", { email, requestId, code }),
    ]);
    expect(responses.map((response) => response.status).sort()).toEqual([
      200, 400,
    ]);
  });

  test("autorizações concorrentes alteram a senha apenas uma vez", async () => {
    const { start, verify, request, updateUser } = setup();
    const { requestId, code } = await start();
    const { resetToken } = await verify(requestId, code);
    const input = { email, requestId, resetToken, password };
    const responses = await Promise.all([
      request("reset", input),
      request("reset", input),
    ]);
    expect(responses.map((response) => response.status).sort()).toEqual([
      200, 400,
    ]);
    expect(updateUser).toHaveBeenCalledTimes(1);
  });

  test("não permite usar autorização para outro email ou desafio", async () => {
    const { start, verify, request, updateUser } = setup();
    const { requestId, code } = await start();
    const { resetToken } = await verify(requestId, code);
    expect(
      (
        await request("reset", {
          email: "other@example.com",
          requestId,
          resetToken,
          password,
        })
      ).status,
    ).toBe(400);
    expect(
      (
        await request("reset", {
          email,
          requestId: crypto.randomUUID(),
          resetToken,
          password,
        })
      ).status,
    ).toBe(400);
    expect(updateUser).not.toHaveBeenCalled();
    expect(
      (await request("reset", { email, requestId, resetToken, password }))
        .status,
    ).toBe(200);
  });

  test("bloqueia redefinição se o email da conta mudou após a verificação", async () => {
    const { start, verify, request, changeEmail, updateUser } = setup();
    const { requestId, code } = await start();
    const { resetToken } = await verify(requestId, code);
    changeEmail("new@example.com");
    expect(
      (await request("reset", { email, requestId, resetToken, password }))
        .status,
    ).toBe(400);
    expect(updateUser).not.toHaveBeenCalled();
  });

  test("falha no envio mantém a resposta genérica e invalida o código", async () => {
    const { start, request, failSender } = setup();
    failSender();
    const { requestId, code } = await start();
    expect((await request("verify", { email, requestId, code })).status).toBe(
      400,
    );
  });

  test("falha no Firebase consome a autorização e impede repetição da atualização", async () => {
    const { start, verify, request, failUpdate, updateUser, advance } = setup();
    const { requestId, code } = await start();
    const { resetToken } = await verify(requestId, code);
    failUpdate();
    expect(
      (await request("reset", { email, requestId, resetToken, password }))
        .status,
    ).toBe(503);
    expect(
      (await request("reset", { email, requestId, resetToken, password }))
        .status,
    ).toBe(400);
    expect(updateUser).toHaveBeenCalledTimes(1);
    advance(60_000);
    await start();
  });

  test("rejeita payload inválido e mantém a autorização para corrigir a senha", async () => {
    const { request, start, verify, updateUser } = setup();
    expect((await request("request", { email: "invalid" })).status).toBe(400);
    const { requestId, code } = await start();
    expect(
      (await request("verify", { email, requestId, code: "12345" })).status,
    ).toBe(400);
    const { resetToken } = await verify(requestId, code);
    expect(
      (
        await request("reset", {
          email,
          requestId,
          resetToken,
          password: "123",
        })
      ).status,
    ).toBe(400);
    expect(updateUser).not.toHaveBeenCalled();
    expect(
      (await request("reset", { email, requestId, resetToken, password }))
        .status,
    ).toBe(200);
  });

  test("retorna indisponibilidade segura quando o Resend não está configurado", async () => {
    const app = passwordRecoveryController(null);
    const response = await app.handle(
      new Request("http://localhost/auth/password-recovery/request", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email }),
      }),
    );
    expect(response.status).toBe(503);
    expect((await response.json()).code).toBe("RECOVERY_UNAVAILABLE");
  });
});

describe("Envio personalizado pelo Resend", () => {
  test("envia email transacional com o código e chave de idempotência", async () => {
    const fetchEmail = mock(async (_url: string, _init?: RequestInit) =>
      Response.json({ id: "email-id" }),
    );
    const sender = new ResendRecoveryEmailSender(
      "test-key",
      "Fichas RPG <test@example.com>",
      fetchEmail,
    );
    await sender.sendCode(email, "012345", "request-id");
    const [url, init] = fetchEmail.mock.calls[0]!;
    expect(url).toBe("https://api.resend.com/emails");
    expect(init?.headers).toMatchObject({
      Authorization: "Bearer test-key",
      "Idempotency-Key": "password-recovery/request-id",
    });
    const body = JSON.parse(init?.body as string);
    expect(body.to).toEqual([email]);
    expect(body.text).toContain("012345");
    expect(body.html).toContain("012345");
    expect(body.subject).toContain("Fichas RPG");
  });
});
