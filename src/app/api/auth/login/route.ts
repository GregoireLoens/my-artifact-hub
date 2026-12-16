import { checkRateLimit, getClientKey, rateLimitResponse } from "@/lib/rate-limit";
import { z } from "zod";
import { NextResponse } from "next/server";
import { assertSameOrigin, establishSession, setActiveWorkspace, verifyPassword } from "@/lib/auth";
import { apiError } from "@/lib/http";
import { findUserByEmail, getWorkspaceForUser } from "@/lib/repository";
import { assertCsrf } from "@/lib/csrf";

export const runtime = "nodejs";

const schema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(1),
});

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    assertCsrf(request);
    const limit = await checkRateLimit(`login:${getClientKey(request)}`, 30, 15 * 60 * 1000);
    if (!limit.ok) return rateLimitResponse(limit);
    const body = schema.parse(await request.json());
    const user = await findUserByEmail(body.email);
    if (!user || !(await verifyPassword(user.passwordHash, body.password))) {
      return NextResponse.json(
        { error: { code: "invalid_credentials", message: "Invalid email or password." } },
        { status: 401 },
      );
    }
    const workspace = await getWorkspaceForUser(user.id);
    await establishSession(user.id);
    if (workspace) await setActiveWorkspace(workspace.id);
    return NextResponse.json({
      user: { id: user.id, email: user.email, displayName: user.displayName },
      workspace: workspace ? { id: workspace.id, name: workspace.name } : null,
    });
  } catch (error) {
    return apiError(error);
  }
}
