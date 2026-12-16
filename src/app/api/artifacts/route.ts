import { NextResponse } from "next/server";
import { assertSameOrigin } from "@/lib/auth";
import { requireRequestAuth } from "@/lib/api-auth";
import { apiError, serializeArtifact } from "@/lib/http";
import { validateCreateInput } from "@/domain/artifact";
import { createArtifact, listArtifactsForUser } from "@/lib/repository";
import { assertCsrf } from "@/lib/csrf";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const { user, workspace } = await requireRequestAuth(request);
    const rows = await listArtifactsForUser(workspace.id, user.id);
    return NextResponse.json({
      artifacts: rows.map((artifact) => ({
        id: artifact.id,
        type: artifact.type,
        title: artifact.title,
        description: artifact.description,
        visibility: artifact.visibility,
        version: artifact.currentVersion,
        updatedAt: artifact.updatedAt.toISOString(),
        url: `/artifacts/${artifact.id}`,
      })),
    });
  } catch (error) {
    return apiError(error);
  }
}

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    assertCsrf(request);
    const { user, workspace } = await requireRequestAuth(request);
    const input = validateCreateInput(await request.json());
    const result = await createArtifact({
      workspaceId: workspace.id,
      ownerId: user.id,
      type: input.type,
      title: input.title,
      description: input.description,
      content: input.content,
      via: "human",
    });
    return NextResponse.json(
      {
        artifact: serializeArtifact(result),
        content: result.version.content,
      },
      { status: 201 },
    );
  } catch (error) {
    return apiError(error);
  }
}
