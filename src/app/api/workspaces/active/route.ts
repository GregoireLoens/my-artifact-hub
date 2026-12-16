import { NextResponse } from "next/server";
import { z } from "zod";
import { assertSameOrigin, setActiveWorkspace } from "@/lib/auth";
import { requireRequestAuth } from "@/lib/api-auth";
import { apiError } from "@/lib/http";
import { getMembership } from "@/lib/repository";
import { assertCsrf } from "@/lib/csrf";

export const runtime = "nodejs";

const schema = z.object({ workspaceId: z.string().uuid() });

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    assertCsrf(request);
    const { user } = await requireRequestAuth(request);
    const { workspaceId } = schema.parse(await request.json());
    const membership = await getMembership(user.id, workspaceId);
    if (!membership) {
      return NextResponse.json(
        { error: { code: "forbidden", message: "You are not a member of this workspace." } },
        { status: 403 },
      );
    }
    await setActiveWorkspace(workspaceId);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return apiError(error);
  }
}
