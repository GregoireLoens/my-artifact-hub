import { NextResponse } from "next/server";
import { assertSameOrigin } from "@/lib/auth";
import { requireRequestAuth } from "@/lib/api-auth";
import { apiError, serializeArtifact } from "@/lib/http";
import { requireArtifactPermission, roleAllows } from "@/lib/access";
import { validateUpdateInput } from "@/domain/artifact";
import { assertCsrf } from "@/lib/csrf";
import {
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
    const { user, workspace } = await requireRequestAuth(request);
    const { id } = await context.params;
    const { artifact: result, role } = await requireArtifactPermission({
      userId: user.id,
      workspaceId: workspace.id,
      artifactId: id,
      permission: "view",
    });
    const [versions, shares] = await Promise.all([
      listVersions(workspace.id, id),
      roleAllows(role, "manage") ? listShareLinks(workspace.id, id) : Promise.resolve([]),
    ]);
    return NextResponse.json({
      artifact: serializeArtifact(result),
      content: result.version.content,
      versions,
      shares,
      role,
      permissions: {
        comment: roleAllows(role, "comment"),
        edit: roleAllows(role, "edit"),
        manage: roleAllows(role, "manage"),
      },
    });
  } catch (error) {
    return apiError(error);
  }
}

export async function PATCH(request: Request, context: Context) {
  try {
    assertSameOrigin(request);
    assertCsrf(request);
    const { user, workspace } = await requireRequestAuth(request);
    const { id } = await context.params;
    await requireArtifactPermission({
      userId: user.id,
      workspaceId: workspace.id,
      artifactId: id,
      permission: "edit",
    });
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
    assertCsrf(request);
    const { user, workspace } = await requireRequestAuth(request);
    const { id } = await context.params;
    const current = await getArtifact(workspace.id, id);
    if (!current) {
      return NextResponse.json({ error: { code: "not_found" } }, { status: 404 });
    }
    await requireArtifactPermission({
      userId: user.id,
      workspaceId: workspace.id,
      artifactId: id,
      permission: "manage",
      artifact: current,
    });
    await softDeleteArtifact({ workspaceId: workspace.id, artifactId: id, actorId: user.id });
    return NextResponse.json({ ok: true });
  } catch (error) {
    return apiError(error);
  }
}
