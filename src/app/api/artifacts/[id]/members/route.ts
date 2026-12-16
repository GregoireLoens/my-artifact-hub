import { NextResponse } from "next/server";
import { z } from "zod";
import { assertSameOrigin } from "@/lib/auth";
import { requireRequestAuth } from "@/lib/api-auth";
import { apiError } from "@/lib/http";
import { requireArtifactPermission } from "@/lib/access";
import { listArtifactShares, shareArtifactWithMember } from "@/lib/repository";
import { assertCsrf } from "@/lib/csrf";
import { checkRateLimit, rateLimitResponse } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string }> };

const schema = z.object({
  email: z.string().trim().email().max(320),
  role: z.enum(["viewer", "commenter", "contributor", "editor"]),
});

export async function GET(request: Request, context: Context) {
  try {
    const { user, workspace } = await requireRequestAuth(request);
    const { id } = await context.params;
    await requireArtifactPermission({
      userId: user.id,
      workspaceId: workspace.id,
      artifactId: id,
      permission: "manage",
    });
    return NextResponse.json({ members: await listArtifactShares(workspace.id, id) });
  } catch (error) {
    return apiError(error);
  }
}

export async function POST(request: Request, context: Context) {
  try {
    assertSameOrigin(request);
    assertCsrf(request);
    const { user, workspace } = await requireRequestAuth(request);
    const { id } = await context.params;
    await requireArtifactPermission({
      userId: user.id,
      workspaceId: workspace.id,
      artifactId: id,
      permission: "manage",
    });
    const limit = await checkRateLimit(`artifact-members:${user.id}`, 120, 60 * 60 * 1000);
    if (!limit.ok) return rateLimitResponse(limit);
    const body = schema.parse(await request.json());
    const share = await shareArtifactWithMember({
      workspaceId: workspace.id,
      artifactId: id,
      email: body.email,
      role: body.role,
      actorId: user.id,
    });
    return NextResponse.json({ share }, { status: 201 });
  } catch (error) {
    return apiError(error);
  }
}
