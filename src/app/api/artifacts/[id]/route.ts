import { NextResponse } from "next/server";
import { assertSameOrigin } from "@/lib/auth";
import { requireRequestAuth } from "@/lib/api-auth";
import { apiError, serializeArtifact } from "@/lib/http";
import { canManageArtifact } from "@/lib/access";
import { validateUpdateInput } from "@/domain/artifact";
import {
  ForbiddenError,
  getArtifact,
  listShareLinks,
  listVersions,
  softDeleteArtifact,
  updateArtifact,
} from "@/lib/repository";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string }> };

export async function GET(request: Request, context: Context) {
  try {
    const { workspace } = await requireRequestAuth(request);
    const { id } = await context.params;
    const result = await getArtifact(workspace.id, id);
    if (!result) {
      return NextResponse.json(
        { error: { code: "not_found", message: "Artifact not found" } },
        { status: 404 },
      );
    }
    const [versions, shares] = await Promise.all([
      listVersions(workspace.id, id),
      listShareLinks(workspace.id, id),
    ]);
    return NextResponse.json({
      artifact: serializeArtifact(result),
      content: result.version.content,
      versions,
      shares,
    });
  } catch (error) {
    return apiError(error);
  }
}

export async function PATCH(request: Request, context: Context) {
  try {
    assertSameOrigin(request);
    const { user, workspace } = await requireRequestAuth(request);
    const { id } = await context.params;
    const current = await getArtifact(workspace.id, id);
    if (!current) {
      return NextResponse.json({ error: { code: "not_found" } }, { status: 404 });
    }
    if (!(await canManageArtifact({ userId: user.id, workspaceId: workspace.id, ownerId: current.artifact.ownerId }))) {
      throw new ForbiddenError("You cannot edit this artifact.");
    }
    const input = validateUpdateInput(await request.json());
    const result = await updateArtifact({
      artifactId: id,
      workspaceId: workspace.id,
      actorId: user.id,
      expectedVersion: input.expectedVersion,
      title: input.title,
      description: input.description,
      content: input.content,
      message: input.message,
      via: "human",
    });
    return NextResponse.json({
      artifact: serializeArtifact(result),
      content: result.version.content,
    });
  } catch (error) {
    return apiError(error);
  }
}

export async function DELETE(request: Request, context: Context) {
  try {
    assertSameOrigin(request);
    const { user, workspace } = await requireRequestAuth(request);
    const { id } = await context.params;
    const current = await getArtifact(workspace.id, id);
    if (!current) {
      return NextResponse.json({ error: { code: "not_found" } }, { status: 404 });
    }
    if (!(await canManageArtifact({ userId: user.id, workspaceId: workspace.id, ownerId: current.artifact.ownerId }))) {
      throw new ForbiddenError("You cannot delete this artifact.");
    }
    await softDeleteArtifact({ workspaceId: workspace.id, artifactId: id, actorId: user.id });
    return NextResponse.json({ ok: true });
  } catch (error) {
    return apiError(error);
  }
}
