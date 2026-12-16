import { NextResponse } from "next/server";
import { z } from "zod";
import { assertSameOrigin, hashPassword, sessionTokenFromRequest, verifyPassword } from "@/lib/auth";
import { requireRequestAuth } from "@/lib/api-auth";
import { apiError } from "@/lib/http";
import { assertCsrf } from "@/lib/csrf";
import { checkRateLimit, rateLimitResponse } from "@/lib/rate-limit";
import { updateUserPassword } from "@/lib/repository";
import { sha256 } from "@/lib/crypto";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const schema = z.object({
  currentPassword: z.string().min(1).max(200),
  newPassword: z.string().min(12).max(200),
});

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    assertCsrf(request);
    if (request.headers.get("authorization")?.startsWith("Bearer ")) {
      return NextResponse.json(
        { error: { code: "forbidden", message: "Password changes require a browser session." } },
        { status: 403 },
      );
    }
    const sessionToken = sessionTokenFromRequest(request);
    if (!sessionToken) {
      return NextResponse.json(
        { error: { code: "unauthorized", message: "Authentication required" } },
        { status: 401 },
      );
    }
    const { user, workspace } = await requireRequestAuth(request);
    const limit = await checkRateLimit(`password-change:${user.id}`, 10, 60 * 60 * 1000);
    if (!limit.ok) return rateLimitResponse(limit);
    const body = schema.parse(await request.json());
    if (!(await verifyPassword(user.passwordHash, body.currentPassword))) {
      return NextResponse.json(
        { error: { code: "invalid_credentials", message: "Current password is incorrect." } },
        { status: 400 },
      );
    }
    await updateUserPassword({
      userId: user.id,
      passwordHash: await hashPassword(body.newPassword),
      keepTokenHash: sha256(sessionToken),
      workspaceId: workspace.id,
      actorId: user.id,
    });
    return NextResponse.json({ ok: true });
  } catch (error) {
    return apiError(error);
  }
}
