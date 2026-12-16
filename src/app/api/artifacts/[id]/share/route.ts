import { checkRateLimit, rateLimitResponse } from "@/lib/rate-limit";
import { NextResponse } from "next/server";
import { assertSameOrigin } from "@/lib/auth";
import { requireRequestAuth } from "@/lib/api-auth";
import { apiError, shareUrl } from "@/lib/http";
import { requireArtifactPermission } from "@/lib/access";
import { createShareLink, listShareLinks } from "@/lib/repository";
import { assertCsrf } from "@/lib/csrf";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string }> };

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
    return NextResponse.json({ shares: await listShareLinks(workspace.id, id) });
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
    const limit = await checkRateLimit(`share:${user.id}`, 60, 60 * 60 * 1000);
    if (!limit.ok) return rateLimitResponse(limit);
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
