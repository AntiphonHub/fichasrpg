import {
  createHmac,
  randomBytes,
  randomInt,
  randomUUID,
  timingSafeEqual,
} from "node:crypto";
import type { Auth, UserRecord } from "firebase-admin/auth";
import type { Firestore } from "firebase-admin/firestore";
import {
  RecoveryEmailDeliveryError,
  type RecoveryEmailSender,
} from "./password-recovery.email";
import type {
  ResetPasswordInput,
  VerifyRecoveryInput,
} from "./password-recovery.schema";

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const CODE_LIFETIME = 10 * MINUTE;
const RESET_LIFETIME = 5 * MINUTE;
const RESEND_INTERVAL = MINUTE;
const MAX_ATTEMPTS = 5;
const MAX_REQUESTS_PER_HOUR = 5;

type Challenge = {
  requestId: string;
  uid: string | null;
  status: "pending" | "verified" | "resetting" | "used";
  codeHash: string | null;
  grantHash: string | null;
  expiresAt: number;
  attempts: number;
  nextRequestAt: number;
  windowStartedAt: number;
  requestsInWindow: number;
  purgeAt: Date;
};

type RateLimit = { windowStartedAt: number; count: number; purgeAt: Date };

export class PasswordRecoveryError extends Error {
  constructor(
    public readonly status: 400 | 429 | 503,
    public readonly code: string,
    message: string,
  ) {
    super(message);
  }
}

const invalidCode = () =>
  new PasswordRecoveryError(
    400,
    "INVALID_RECOVERY_CODE",
    "Código inválido, expirado ou já utilizado. Confira o código ou solicite outro.",
  );
const invalidToken = () =>
  new PasswordRecoveryError(
    400,
    "INVALID_RECOVERY_TOKEN",
    "Esta recuperação expirou ou já foi utilizada. Solicite outro código.",
  );
const rateLimited = () =>
  new PasswordRecoveryError(
    429,
    "RECOVERY_RATE_LIMIT",
    "Aguarde alguns instantes antes de tentar novamente.",
  );
const unavailable = () =>
  new PasswordRecoveryError(
    503,
    "RECOVERY_UNAVAILABLE",
    "Não foi possível redefinir a senha. Solicite outro código e tente novamente.",
  );

function hasPasswordAccount(user: UserRecord, email: string) {
  return (
    !user.disabled &&
    user.email?.toLowerCase() === email &&
    user.providerData.some((provider) => provider.providerId === "password")
  );
}

function matchesHash(expected: string | null, actual: string) {
  if (!expected) return false;
  const stored = Buffer.from(expected, "hex");
  const calculated = Buffer.from(actual, "hex");
  return (
    stored.length === calculated.length && timingSafeEqual(stored, calculated)
  );
}

export class PasswordRecoveryService {
  constructor(
    private readonly auth: Pick<
      Auth,
      "getUserByEmail" | "getUser" | "updateUser"
    >,
    private readonly firestore: Pick<
      Firestore,
      "collection" | "runTransaction"
    >,
    private readonly sender: RecoveryEmailSender,
    private readonly secret: string,
    private readonly now = Date.now,
    private readonly delay = (ms: number) =>
      new Promise<void>((resolve) => setTimeout(resolve, ms)),
  ) {}

  private hash(...parts: string[]) {
    return createHmac("sha256", this.secret)
      .update(JSON.stringify(parts))
      .digest("hex");
  }

  private challengeRef(email: string) {
    return this.firestore
      .collection("passwordRecoveryChallenges")
      .doc(this.hash("email", email));
  }

  private async limitIp(
    ip: string | undefined,
    operation: "request" | "verify" | "reset",
  ) {
    if (!ip) return;
    const ref = this.firestore
      .collection("passwordRecoveryRateLimits")
      .doc(this.hash("ip", operation, ip));
    const limit = operation === "request" ? 20 : 100;
    await this.firestore.runTransaction(async (transaction) => {
      const snapshot = await transaction.get(ref);
      const stored = snapshot.data() as RateLimit | undefined;
      const now = this.now();
      const current =
        stored && now - stored.windowStartedAt < HOUR
          ? stored
          : { windowStartedAt: now, count: 0 };
      if (current.count >= limit) throw rateLimited();
      transaction.set(ref, {
        windowStartedAt: current.windowStartedAt,
        count: current.count + 1,
        purgeAt: new Date(current.windowStartedAt + HOUR),
      });
    });
  }

  async requestCode(email: string, ip?: string) {
    await this.limitIp(ip, "request");
    const startedAt = this.now();
    const requestId = randomUUID();
    const code = randomInt(0, 1_000_000).toString().padStart(6, "0");
    const ref = this.challengeRef(email);

    await this.firestore.runTransaction(async (transaction) => {
      const snapshot = await transaction.get(ref);
      const previous = snapshot.data() as Challenge | undefined;
      const now = this.now();
      const activeWindow = previous && now - previous.windowStartedAt < HOUR;
      const windowStartedAt = activeWindow ? previous.windowStartedAt : now;
      const requestsInWindow = activeWindow ? previous.requestsInWindow : 0;
      if (
        previous &&
        (now < previous.nextRequestAt ||
          ((previous.status === "verified" ||
            previous.status === "resetting") &&
            now < previous.expiresAt))
      ) {
        throw rateLimited();
      }
      if (requestsInWindow >= MAX_REQUESTS_PER_HOUR) throw rateLimited();

      const challenge: Challenge = {
        requestId,
        uid: null,
        status: "pending",
        codeHash: this.hash("code", requestId, code),
        grantHash: null,
        expiresAt: now + CODE_LIFETIME,
        attempts: 0,
        nextRequestAt: now + RESEND_INTERVAL,
        windowStartedAt,
        requestsInWindow: requestsInWindow + 1,
        purgeAt: new Date(now + 24 * HOUR),
      };
      transaction.set(ref, challenge);
    });

    try {
      const user = await this.findPasswordAccount(email);
      if (user) {
        const attached = await this.firestore.runTransaction(
          async (transaction) => {
            const snapshot = await transaction.get(ref);
            const challenge = snapshot.data() as Challenge | undefined;
            if (
              !challenge ||
              challenge.requestId !== requestId ||
              challenge.status !== "pending" ||
              challenge.expiresAt <= this.now()
            )
              return false;
            transaction.update(ref, { uid: user.uid });
            return true;
          },
        );
        if (attached) await this.sender.sendCode(email, code, requestId);
      }
    } catch (error) {
      // Não revele ao solicitante a existência da conta nem dados do provedor.
      // Invalidar o desafio também cobre uma entrega cujo resultado foi incerto.
      console.error(
        "Falha na entrega do código de recuperação.",
        error instanceof RecoveryEmailDeliveryError
          ? `HTTP ${error.status}`
          : error instanceof Error
            ? error.name
            : "unknown",
      );
      await this.finishChallenge(email, requestId, "pending");
    }

    // Reduz a diferença de tempo entre contas encontradas e desconhecidas.
    await this.delay(Math.max(0, 1_000 - (this.now() - startedAt)));
    return {
      requestId,
      expiresIn: CODE_LIFETIME / 1_000,
      resendAfter: RESEND_INTERVAL / 1_000,
    };
  }

  private async findPasswordAccount(email: string) {
    try {
      const user = await this.auth.getUserByEmail(email);
      return hasPasswordAccount(user, email) ? user : null;
    } catch (error) {
      if (
        typeof error === "object" &&
        error !== null &&
        "code" in error &&
        error.code === "auth/user-not-found"
      )
        return null;
      throw error;
    }
  }

  async verifyCode(
    { email, requestId, code }: VerifyRecoveryInput,
    ip?: string,
  ) {
    await this.limitIp(ip, "verify");
    const resetToken = randomBytes(32).toString("base64url");
    const ref = this.challengeRef(email);
    const verified = await this.firestore.runTransaction(
      async (transaction) => {
        const snapshot = await transaction.get(ref);
        const challenge = snapshot.data() as Challenge | undefined;
        const now = this.now();
        if (
          !challenge ||
          challenge.requestId !== requestId ||
          challenge.status !== "pending" ||
          now >= challenge.expiresAt ||
          challenge.attempts >= MAX_ATTEMPTS
        )
          return false;

        if (
          !challenge.uid ||
          !matchesHash(challenge.codeHash, this.hash("code", requestId, code))
        ) {
          const attempts = challenge.attempts + 1;
          transaction.update(ref, {
            attempts,
            ...(attempts >= MAX_ATTEMPTS
              ? { codeHash: null, status: "used" }
              : {}),
          });
          return false;
        }

        transaction.update(ref, {
          status: "verified",
          codeHash: null,
          grantHash: this.hash("grant", requestId, resetToken),
          expiresAt: now + RESET_LIFETIME,
        });
        return true;
      },
    );
    if (!verified) throw invalidCode();
    return { resetToken, expiresIn: RESET_LIFETIME / 1_000 };
  }

  async resetPassword(
    { email, requestId, resetToken, password }: ResetPasswordInput,
    ip?: string,
  ) {
    await this.limitIp(ip, "reset");
    const ref = this.challengeRef(email);
    const uid = await this.firestore.runTransaction(async (transaction) => {
      const snapshot = await transaction.get(ref);
      const challenge = snapshot.data() as Challenge | undefined;
      const now = this.now();
      if (
        !challenge?.uid ||
        challenge.requestId !== requestId ||
        challenge.status !== "verified" ||
        now >= challenge.expiresAt ||
        !matchesHash(
          challenge.grantHash,
          this.hash("grant", requestId, resetToken),
        )
      ) {
        throw invalidToken();
      }
      // Consuma a autorização antes da operação externa. Mesmo se o Firebase
      // falhar ou a resposta se perder, ela nunca poderá alterar a senha de novo.
      transaction.update(ref, {
        status: "resetting",
        grantHash: null,
        expiresAt: now + CODE_LIFETIME,
      });
      return challenge.uid;
    });

    try {
      const user = await this.auth.getUser(uid);
      if (!hasPasswordAccount(user, email)) throw invalidToken();
      await this.auth.updateUser(uid, { password });
    } catch (error) {
      if (error instanceof PasswordRecoveryError) throw error;
      throw unavailable();
    } finally {
      await this.finishChallenge(email, requestId, "resetting");
    }
  }

  private async finishChallenge(
    email: string,
    requestId: string,
    status: Challenge["status"],
  ) {
    const ref = this.challengeRef(email);
    try {
      await this.firestore.runTransaction(async (transaction) => {
        const snapshot = await transaction.get(ref);
        const challenge = snapshot.data() as Challenge | undefined;
        if (challenge?.requestId === requestId && challenge.status === status) {
          transaction.update(ref, {
            status: "used",
            codeHash: null,
            grantHash: null,
            expiresAt: this.now(),
          });
        }
      });
    } catch {
      // A autorização já foi consumida antes de atualizar a senha.
      console.error("Falha ao finalizar o desafio de recuperação.");
    }
  }
}
