import crypto from "node:crypto";
import bcrypt from "bcryptjs";

export interface DemoUser {
  id: string;
  email: string;
  name: string;
}

export interface CredentialsInput {
  email?: string | null;
  password?: string | null;
}

export type AuthEnv = Record<string, string | undefined>;

let ephemeralDevSecret: string | null = null;

/**
 * Resolves the NextAuth signing secret from the environment.
 * Throws in production when NEXTAUTH_SECRET is unset; generates a single
 * per-process ephemeral secret in non-production environments so builds and
 * local development never rely on a hardcoded secret.
 */
export function resolveAuthSecret(env: AuthEnv = process.env): string {
  const configured = env.NEXTAUTH_SECRET?.trim();
  if (configured && configured.length > 0) {
    return configured;
  }

  if (env.NODE_ENV === "production") {
    throw new Error(
      "NEXTAUTH_SECRET environment variable must be set in production."
    );
  }

  if (!ephemeralDevSecret) {
    ephemeralDevSecret = crypto.randomBytes(32).toString("hex");
  }
  return ephemeralDevSecret;
}

/**
 * Resets the memoized ephemeral dev secret (for unit tests).
 */
export function resetEphemeralAuthSecretForTests(): void {
  ephemeralDevSecret = null;
}

function timingSafeEqualString(a: string, b: string): boolean {
  const digestA = crypto.createHash("sha256").update(a, "utf8").digest();
  const digestB = crypto.createHash("sha256").update(b, "utf8").digest();
  return crypto.timingSafeEqual(digestA, digestB);
}

/**
 * Verifies a plaintext password against a stored bcrypt ($2a$/$2b$/$2y$) or
 * prefixed SHA-256 (sha256:<64-hex>) digest. Fails closed on unsupported formats.
 */
export async function verifyPasswordHash(
  password: string,
  storedHash: string
): Promise<boolean> {
  if (!password || !storedHash) {
    return false;
  }

  const trimmedHash = storedHash.trim();
  if (/^\$2[aby]\$\d{2}\$[./A-Za-z0-9]{53}$/.test(trimmedHash)) {
    return bcrypt.compare(password, trimmedHash);
  }

  if (/^sha256:[a-f0-9]{64}$/i.test(trimmedHash)) {
    const expectedHex = trimmedHash.slice("sha256:".length).toLowerCase();
    const actualHex = crypto
      .createHash("sha256")
      .update(password, "utf8")
      .digest("hex");
    return crypto.timingSafeEqual(
      Buffer.from(actualHex, "hex"),
      Buffer.from(expectedHex, "hex")
    );
  }

  return false;
}

/**
 * Authorizes credentials strictly against NODEPULSE_DEMO_EMAIL and
 * NODEPULSE_DEMO_PASSWORD_HASH. Fails closed (returns null) when unconfigured.
 */
export async function authorizeDemoCredentials(
  credentials: CredentialsInput | undefined,
  env: AuthEnv = process.env
): Promise<DemoUser | null> {
  const email = credentials?.email?.trim().toLowerCase();
  const password = credentials?.password;

  if (!email || !password) {
    return null;
  }

  const configuredEmail = env.NODEPULSE_DEMO_EMAIL?.trim().toLowerCase();
  const configuredHash = env.NODEPULSE_DEMO_PASSWORD_HASH?.trim();

  if (!configuredEmail || !configuredHash) {
    return null;
  }

  const emailMatches = timingSafeEqualString(email, configuredEmail);
  const passwordMatches = await verifyPasswordHash(password, configuredHash);

  if (!emailMatches || !passwordMatches) {
    return null;
  }

  return {
    id: "operator-1",
    email: configuredEmail,
    name: "NodePulse Operator",
  };
}

const NODE_ID_PATTERN = /^[a-zA-Z0-9_-]{2,64}$/;

/**
 * Validates a DePIN node identifier (2-64 alphanumeric, hyphen, or underscore characters).
 */
export function isValidNodeId(nodeId: unknown): nodeId is string {
  return typeof nodeId === "string" && NODE_ID_PATTERN.test(nodeId);
}
