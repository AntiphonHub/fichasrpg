import type { Auth, DecodedIdToken } from "firebase-admin/auth";
import type { Firestore } from "firebase-admin/firestore";
import type { OnboardingInput, Pronouns } from "./auth.schema";

type Provider = "password" | "google.com";

type Identity = {
  uid: string;
  email: string;
  emailVerified: boolean;
  provider: Provider;
  suggestedDisplayName: string | null;
};

type Profile = Omit<OnboardingInput, "pronouns"> & { uid: string; pronouns: Pronouns };

export class AuthError extends Error {
  constructor(
    public readonly status: 401 | 403 | 409,
    public readonly code: string,
    message: string,
  ) {
    super(message);
  }
}

const invalidTokenCodes = new Set([
  "auth/argument-error",
  "auth/invalid-argument",
  "auth/invalid-id-token",
  "auth/id-token-expired",
  "auth/id-token-revoked",
  "auth/user-not-found",
  "auth/user-disabled",
]);

export class AuthService {
  constructor(
    private readonly auth: Pick<Auth, "verifyIdToken">,
    private readonly firestore: Pick<Firestore, "collection" | "runTransaction">,
  ) {}

  async authenticate(authorization: string | null): Promise<Identity> {
    const token = authorization?.match(/^Bearer ([^\s]+)$/i)?.[1];
    if (!token) {
      throw new AuthError(401, "UNAUTHENTICATED", "Informe um token de autenticação válido.");
    }

    let decoded: DecodedIdToken;
    try {
      decoded = await this.auth.verifyIdToken(token, true);
    } catch (error) {
      if (typeof error === "object" && error !== null && "code" in error && invalidTokenCodes.has(String(error.code))) {
        throw new AuthError(401, "UNAUTHENTICATED", "Sessão inválida ou expirada.");
      }
      throw error;
    }

    const provider = decoded.firebase.sign_in_provider;
    if ((provider !== "password" && provider !== "google.com") || !decoded.email) {
      throw new AuthError(403, "UNSUPPORTED_PROVIDER", "Entre com email e senha ou com Google.");
    }

    return {
      uid: decoded.uid,
      email: decoded.email,
      emailVerified: decoded.email_verified === true,
      provider,
      suggestedDisplayName: typeof decoded.name === "string" ? decoded.name : null,
    };
  }

  async getSession(identity: Identity) {
    const snapshot = await this.firestore.collection("users").doc(identity.uid).get();
    const profile = snapshot.exists ? snapshot.data() as Profile : null;
    return {
      identity,
      onboardingRequired: profile === null,
      profile: profile ? { ...profile, pronouns: profile.pronouns ?? null } : null,
    };
  }

  async requireAccount(request: Request) {
    const identity = await this.authenticate(request.headers.get("authorization"));
    const { profile } = await this.getSession(identity);
    if (!profile) throw new AuthError(403, "ONBOARDING_REQUIRED", "Conclua seu cadastro para continuar.");
    return { uid: identity.uid, birthDate: profile.birthDate, username: profile.username };
  }

  async completeOnboarding(identity: Identity, input: OnboardingInput) {
    const userRef = this.firestore.collection("users").doc(identity.uid);
    const usernameRef = this.firestore.collection("usernames").doc(input.username);

    return this.firestore.runTransaction(async (transaction) => {
      const user = await transaction.get(userRef);
      if (user.exists) {
        const stored = user.data() as Profile;
        const profile = { ...stored, pronouns: stored.pronouns ?? null };
        if (profile.username === input.username && profile.displayName === input.displayName && profile.birthDate === input.birthDate && profile.pronouns === (input.pronouns ?? null)) {
          return { created: false, profile };
        }
        throw new AuthError(409, "ONBOARDING_COMPLETED", "O cadastro já foi concluído.");
      }

      const username = await transaction.get(usernameRef);
      if (username.exists) {
        throw new AuthError(409, "USERNAME_TAKEN", "Este nome de usuário já está em uso.");
      }

      const profile: Profile = { uid: identity.uid, ...input, pronouns: input.pronouns ?? null };
      transaction.create(userRef, profile);
      transaction.create(usernameRef, { uid: identity.uid });
      return { created: true, profile };
    });
  }

  async updatePronouns(identity: Identity, pronouns: Pronouns) {
    const userRef = this.firestore.collection("users").doc(identity.uid);
    return this.firestore.runTransaction(async (transaction) => {
      const user = await transaction.get(userRef);
      if (!user.exists) {
        throw new AuthError(409, "ONBOARDING_REQUIRED", "Conclua o cadastro antes de alterar seus pronomes.");
      }
      transaction.update(userRef, { pronouns });
      return { pronouns };
    });
  }
}
