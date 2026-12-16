import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { hash, verify } from "@node-rs/argon2";
import { env } from "@/lib/env";
import { authenticateOAuthToken } from "@/lib/oauth";
import {
  authenticatePat,
  createSession,
  getSessionUser,
  revokeSession,
  type UnauthorizedError,
} from "@/lib/repository";

const SESSION_COOKIE = "ha_session";
const WORKSPACE_COOKIE = "ha_workspace";

export async function hashPassword(password: string): Promise<string> {
  if (password.length < 12) {
    throw new Error("PASSWORD_TOO_SHORT");
  }
  return hash(password);
}

export async function verifyPassword(passwordHash: string, password: string): Promise<boolean> {
  return verify(passwordHash, password);
}

export async function establishSession(userId: string): Promise<void> {
  const { token, expiresAt } = await createSession(userId);
  const store = await cookies();
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: new URL(env().PUBLIC_BASE_URL).protocol === "https:",
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });
}

export async function destroySession(): Promise<void> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (token) await revokeSession(token);
  store.delete(SESSION_COOKIE);
  store.delete(WORKSPACE_COOKIE);
}

export async function currentSession() {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const workspaceId = store.get(WORKSPACE_COOKIE)?.value;
  return getSessionUser(token, workspaceId);
}

export async function setActiveWorkspace(workspaceId: string): Promise<void> {
  const store = await cookies();
  store.set(WORKSPACE_COOKIE, workspaceId, {
    httpOnly: true,
    secure: new URL(env().PUBLIC_BASE_URL).protocol === "https:",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  });
}

export async function requireSession() {
  const session = await currentSession();
  if (!session) redirect("/login");
  return session;
}

export async function optionalSession() {
  return currentSession();
}

export function sessionTokenFromRequest(request: Request): string | null {
  const cookieHeader = request.headers.get("cookie") ?? "";
  const token = cookieHeader
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${SESSION_COOKIE}=`))
    ?.slice(SESSION_COOKIE.length + 1);
  return token ? decodeURIComponent(token) : null;
}

export async function sessionFromRequest(request: Request) {
  const authorization = request.headers.get("authorization");
  if (authorization?.startsWith("Bearer ")) {
    const bearer = authorization.slice("Bearer ".length).trim();
    return (await authenticatePat(bearer)) ?? authenticateOAuthToken(bearer);
  }

  const cookieHeader = request.headers.get("cookie") ?? "";
  const token = sessionTokenFromRequest(request);
  if (!token) return null;
  const workspaceId = cookieHeader
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${WORKSPACE_COOKIE}=`))
    ?.slice(WORKSPACE_COOKIE.length + 1);
  return getSessionUser(token, workspaceId ? decodeURIComponent(workspaceId) : undefined);
}

export function assertSameOrigin(request: Request): void {
  const origin = request.headers.get("origin");
  if (!origin) return;
  const expected = new URL(env().PUBLIC_BASE_URL).origin;
  if (origin !== expected) {
    throw new Error("INVALID_ORIGIN");
  }
}

export function isUnauthorized(error: unknown): error is UnauthorizedError {
  return error instanceof Error && error.name === "UnauthorizedError";
}
