import { createHash, randomBytes } from "node:crypto";

export function sha256(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}

export function randomToken(prefix = ""): string {
  return `${prefix}${randomBytes(32).toString("base64url")}`;
}

export function tokenHint(token: string): string {
  return `${token.slice(0, 12)}…${token.slice(-4)}`;
}

export function contentHash(content: unknown): string {
  return `sha256:${sha256(JSON.stringify(content))}`;
}

export function pkceChallenge(verifier: string): string {
  return createHash("sha256").update(verifier).digest("base64url");
}
