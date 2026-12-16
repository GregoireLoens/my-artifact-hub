import { NextResponse } from "next/server";
import { sql } from "drizzle-orm";
import { getDb } from "@/db";

export type RateLimitResult = {
  ok: boolean;
  remaining: number;
  resetAt: number;
  retryAfter: number;
};

export function getClientKey(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  return forwarded?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "local";
}

/**
 * PostgreSQL-backed fixed-window limiter. Counters live in the database so
 * every app instance enforces the same quota (works across replicas).
 */
export async function checkRateLimit(
  key: string,
  limit: number,
  windowMs: number,
): Promise<RateLimitResult> {
  const db = getDb();
  const resetDate = new Date(Date.now() + windowMs);
  const result = await db.execute(sql`
    insert into rate_limits ("key", count, reset_at)
    values (${key}, 1, ${resetDate})
    on conflict ("key") do update set
      count = case when rate_limits.reset_at <= now() then 1 else rate_limits.count + 1 end,
      reset_at = case when rate_limits.reset_at <= now() then ${resetDate} else rate_limits.reset_at end
    returning count, reset_at
  `);
  const row = result.rows[0] as { count: number | string; reset_at: Date | string };
  const count = Number(row.count);
  const resetAt = new Date(row.reset_at).getTime();
  const now = Date.now();
  if (count === 1 && Math.random() < 0.01) {
    void db
      .execute(sql`delete from rate_limits where reset_at < now() - interval '1 day'`)
      .catch(() => {});
  }
  return {
    ok: count <= limit,
    remaining: Math.max(0, limit - count),
    resetAt,
    retryAfter: count > limit ? Math.max(1, Math.ceil((resetAt - now) / 1000)) : 0,
  };
}

export function rateLimitResponse(result: RateLimitResult): NextResponse {
  const response = NextResponse.json(
    { error: { code: "rate_limited", message: "Too many requests. Try again later." } },
    { status: 429 },
  );
  response.headers.set("X-RateLimit-Remaining", String(result.remaining));
  response.headers.set("X-RateLimit-Reset", String(Math.ceil(result.resetAt / 1000)));
  response.headers.set("Retry-After", String(Math.max(1, result.retryAfter)));
  return response;
}

export function withRateLimitHeaders(response: Response, result: RateLimitResult): Response {
  response.headers.set("X-RateLimit-Remaining", String(result.remaining));
  response.headers.set("X-RateLimit-Reset", String(Math.ceil(result.resetAt / 1000)));
  if (result.retryAfter) response.headers.set("Retry-After", String(result.retryAfter));
  return response;
}
