import crypto from "crypto";

/** URL-safe random token; only its hash is ever stored. */
export function generateToken(bytes = 32): string {
  return crypto.randomBytes(bytes).toString("base64url");
}

export function hashToken(raw: string): string {
  return crypto.createHash("sha256").update(raw).digest("hex");
}

/** Random password nobody knows; used for accounts that must go through the invite flow. */
export function unusablePassword(): string {
  return crypto.randomBytes(48).toString("base64url");
}
