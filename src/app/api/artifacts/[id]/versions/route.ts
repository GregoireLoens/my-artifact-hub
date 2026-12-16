import { NextResponse } from "next/server";
import { requireRequestAuth } from "@/lib/api-auth";
import { apiError } from "@/lib/http";
import { listVersions } from "@/lib/repository";
import { requireArtifactPermission } from "@/lib/access";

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
      permission: "view",
    });
    return NextResponse.json({ versions: await listVersions(workspace.id, id) });
  } catch (error) {
    return apiError(error);
  }
}
