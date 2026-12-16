import { NextResponse } from "next/server";
import { assertSameOrigin } from "@/lib/auth";
import { requireRequestAuth } from "@/lib/api-auth";
import { apiError } from "@/lib/http";
import { requireArtifactPermission } from "@/lib/access";
import { removeArtifactShare } from "@/lib/repository";
import { assertCsrf } from "@/lib/csrf";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string; userId: string }> };

export async function DELETE(request: Request, context: Context) {
  try {
    assertSameOrigin(request);
    assertCsrf(request);
    const { user, workspace } = await requireRequestAuth(request);
    const { id, userId } = await context.params;
    await requireArtifactPermission({
      userId: user.id,
      workspaceId: workspace.id,
      artifactId: id,
      permission: "manage",
    });
    await removeArtifactShare({
      workspaceId: workspace.id,
      artifactId: id,
      userId,
      actorId: user.id,
    });
    return NextResponse.json({ ok: true });
  } catch (error) {
    return apiError(error);
  }
}
