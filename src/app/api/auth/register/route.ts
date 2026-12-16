import { checkRateLimit, getClientKey, rateLimitResponse } from "@/lib/rate-limit";
import { z } from "zod";
import { NextResponse } from "next/server";
import { assertSameOrigin, establishSession, hashPassword, setActiveWorkspace } from "@/lib/auth";
import { apiError } from "@/lib/http";
import { createUser } from "@/lib/repository";
import { assertCsrf } from "@/lib/csrf";

export const runtime = "nodejs";

const schema = z.object({
  email: z.string().trim().email().max(320),
  password: z.string().min(12).max(200),
  displayName: z.string().trim().min(1).max(80),
});

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    assertCsrf(request);
    const limit = await checkRateLimit(`register:${getClientKey(request)}`, 30, 60 * 60 * 1000);
    if (!limit.ok) return rateLimitResponse(limit);
    const body = schema.parse(await request.json());
    const { user, workspace } = await createUser({
      email: body.email,
      passwordHash: await hashPassword(body.password),
      displayName: body.displayName,
    });
    await establishSession(user.id);
    await setActiveWorkspace(workspace.id);
    return NextResponse.json(
      {
        user: { id: user.id, email: user.email, displayName: user.displayName },
        workspace: { id: workspace.id, name: workspace.name },
      },
      { status: 201 },
    );
  } catch (error) {
    if (error instanceof Error && error.message === "EMAIL_TAKEN") {
      return NextResponse.json(
        { error: { code: "email_taken", message: "This email already has an account." } },
        { status: 409 },
      );
    }
    return apiError(error);
  }
}
