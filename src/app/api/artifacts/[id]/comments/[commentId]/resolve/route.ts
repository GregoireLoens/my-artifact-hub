import { NextResponse } from "next/server";
import { assertSameOrigin } from "@/lib/auth";
import { requireRequestAuth } from "@/lib/api-auth";
import { apiError } from "@/lib/http";
import { resolveComment } from "@/lib/repository";
import { assertCsrf } from "@/lib/csrf";
import { requireArtifactPermission } from "@/lib/access";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string; commentId: string }> };

export async function POST(request: Request, context: Context) {
  try {
    assertSameOrigin(request);
    assertCsrf(request);
    const { user, workspace } = await requireRequestAuth(request);
    const { id, commentId } = await context.params;
    await requireArtifactPermission({
      userId: user.id,
      workspaceId: workspace.id,
      artifactId: id,
      permission: "comment",
    });
    const comment = await resolveComment({
      workspaceId: workspace.id,
      artifactId: id,
      commentId,
      actorId: user.id,
    });
    return NextResponse.json({ comment });
  } catch (error) {
    return apiError(error);
  }
}
