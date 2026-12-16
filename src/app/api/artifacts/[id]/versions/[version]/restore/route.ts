import { NextResponse } from "next/server";
import { assertSameOrigin } from "@/lib/auth";
import { requireRequestAuth } from "@/lib/api-auth";
import { apiError, serializeArtifact } from "@/lib/http";
import { requireArtifactPermission } from "@/lib/access";
import { getArtifact, restoreVersion } from "@/lib/repository";
import { assertCsrf } from "@/lib/csrf";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string; version: string }> };

export async function POST(request: Request, context: Context) {
  try {
    assertSameOrigin(request);
    assertCsrf(request);
    const { user, workspace } = await requireRequestAuth(request);
    const { id, version } = await context.params;
    const number = Number(version);
    if (!Number.isInteger(number) || number < 1) {
      return NextResponse.json(
        { error: { code: "invalid_version", message: "Version must be a positive integer." } },
        { status: 400 },
      );
    }
    const current = await getArtifact(workspace.id, id);
    if (!current) {
      return NextResponse.json({ error: { code: "not_found" } }, { status: 404 });
    }
    await requireArtifactPermission({
      userId: user.id,
      workspaceId: workspace.id,
      artifactId: id,
      permission: "edit",
      artifact: current,
    });
    const result = await restoreVersion({
      workspaceId: workspace.id,
      artifactId: id,
      version: number,
      actorId: user.id,
    });
    return NextResponse.json({
      artifact: serializeArtifact(result),
      content: result.version.content,
    });
  } catch (error) {
    return apiError(error);
  }
}
