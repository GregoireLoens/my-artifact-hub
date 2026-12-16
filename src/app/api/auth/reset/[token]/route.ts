import { NextResponse } from "next/server";
import { z } from "zod";
import { assertSameOrigin, hashPassword } from "@/lib/auth";
import { apiError } from "@/lib/http";
import { assertCsrf } from "@/lib/csrf";
import { checkRateLimit, getClientKey, rateLimitResponse } from "@/lib/rate-limit";
import { consumePasswordReset } from "@/lib/repository";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Context = { params: Promise<{ token: string }> };

const schema = z.object({
  password: z.string().min(12).max(200),
});

export async function POST(request: Request, context: Context) {
  try {
    assertSameOrigin(request);
    assertCsrf(request);
    const limit = await checkRateLimit(`password-reset:${getClientKey(request)}`, 20, 60 * 60 * 1000);
    if (!limit.ok) return rateLimitResponse(limit);
    const { token } = await context.params;
    const body = schema.parse(await request.json());
    const user = await consumePasswordReset({
      token,
      passwordHash: await hashPassword(body.password),
    });
    return NextResponse.json({ ok: true, email: user.email });
  } catch (error) {
    return apiError(error);
  }
}
