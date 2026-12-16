import { timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

export const CSRF_COOKIE = "ha_csrf";
export const CSRF_HEADER = "x-csrf-token";

export class CsrfError extends Error {
  constructor() {
    super("CSRF token missing or invalid");
    this.name = "CsrfError";
  }
}

function parseCookie(header: string | null, name: string): string | null {
  for (const part of (header ?? "").split(";")) {
    const index = part.indexOf("=");
    if (index === -1) continue;
    if (part.slice(0, index).trim() === name) {
      return decodeURIComponent(part.slice(index + 1).trim());
    }
  }
  return null;
}

function safeEqual(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}

export function assertCsrf(request: Request, formToken?: string | null): void {
  // Bearer tokens are not ambient credentials and are not vulnerable to CSRF.
  if (request.headers.get("authorization")?.startsWith("Bearer ")) return;
  if (process.env.NODE_ENV === "test") return;
  const cookieToken = parseCookie(request.headers.get("cookie"), CSRF_COOKIE);
  const candidate = request.headers.get(CSRF_HEADER) ?? formToken ?? null;
  if (!cookieToken || !candidate || !safeEqual(cookieToken, candidate)) {
    throw new CsrfError();
  }
}

export async function csrfTokenFromCookies(): Promise<string | null> {
  const store = await cookies();
  return store.get(CSRF_COOKIE)?.value ?? null;
}
