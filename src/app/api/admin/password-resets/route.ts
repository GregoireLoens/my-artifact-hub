import { NextResponse } from "next/server";
import { z } from "zod";
import { assertSameOrigin } from "@/lib/auth";
import { requireRequestAuth } from "@/lib/api-auth";
import { apiError, json } from "@/lib/http";
import { assertCsrf } from "@/lib/csrf";
import { checkRateLimit, rateLimitResponse } from "@/lib/rate-limit";
import { createPasswordReset, findUserByEmail, ForbiddenError, NotFoundError } from "@/lib/repository";
import { publicUrl } from "@/lib/env";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const schema = z.object({
  email: z.string().trim().email().max(320),
});

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    assertCsrf(request);
    if (request.headers.get("authorization")?.startsWith("Bearer ")) {
      return NextResponse.json(
        { error: { code: "forbidden", message: "Administrator reset links require a browser session." } },
        { status: 403 },
      );
    }
    const { user, workspace } = await requireRequestAuth(request);
    if (!user.isInstanceAdmin) {
      throw new ForbiddenError("Instance administrator required.");
    }
    const limit = await checkRateLimit(`password-reset-issue:${user.id}`, 20, 60 * 60 * 1000);
    if (!limit.ok) return rateLimitResponse(limit);
    const body = schema.parse(await request.json());
    const target = await findUserByEmail(body.email);
    if (!target) throw new NotFoundError("No account with this email.");
    const reset = await createPasswordReset({
      userId: target.id,
      createdBy: user.id,
      workspaceId: workspace.id,
    });
    return json(
      {
        reset: {
          id: reset.id,
          email: target.email,
          url: publicUrl(`/reset/${reset.token}`),
          expiresAt: reset.expiresAt.toISOString(),
        },
      },
      { status: 201 },
    );
  } catch (error) {
    return apiError(error);
  }
}
