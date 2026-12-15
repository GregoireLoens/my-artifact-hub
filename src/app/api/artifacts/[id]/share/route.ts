import { NextResponse } from "next/server";
import { assertSameOrigin } from "@/lib/auth";
import { requireRequestAuth } from "@/lib/api-auth";
import { apiError, shareUrl } from "@/lib/http";
import { canManageArtifact } from "@/lib/access";
import { createShareLink, ForbiddenError, getArtifact, listShareLinks } from "@/lib/repository";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string }> };

export async function GET(request: Request, context: Context) {
  try {
    const { workspace } = await requireRequestAuth(request);
    const { id } = await context.params;
    return NextResponse.json({ shares: await listShareLinks(workspace.id, id) });
  } catch (error) {
    return apiError(error);
  }
}

export async function POST(request: Request, context: Context) {
  try {
    assertSameOrigin(request);
    const { user, workspace } = await requireRequestAuth(request);
    const { id } = await context.params;
    const artifact = await getArtifact(workspace.id, id);
    if (!artifact) {
      return NextResponse.json({ error: { code: "not_found" } }, { status: 404 });
    }
    if (!(await canManageArtifact({ userId: user.id, workspaceId: workspace.id, ownerId: artifact.artifact.ownerId }))) {
      throw new ForbiddenError("You cannot share this artifact.");
    }
    const body = await request.json().catch(() => ({}));
    const versionMode = body?.versionMode === "snapshot" ? "snapshot" : "live";
    const share = await createShareLink({
      workspaceId: workspace.id,
      artifactId: id,
      actorId: user.id,
      versionMode,
    });
    return NextResponse.json(
      {
        share: { id: share.id, mode: versionMode, url: shareUrl(share.token) },
      },
      { status: 201 },
    );
  } catch (error) {
    return apiError(error);
  }
}
