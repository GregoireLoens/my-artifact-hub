import { checkRateLimit, rateLimitResponse } from "@/lib/rate-limit";
import { NextResponse } from "next/server";
import { z } from "zod";
import { assertSameOrigin } from "@/lib/auth";
import { requireRequestAuth } from "@/lib/api-auth";
import { apiError } from "@/lib/http";
import { createComment, listComments } from "@/lib/repository";
import { assertCsrf } from "@/lib/csrf";
import { requireArtifactPermission } from "@/lib/access";
import { commentAnchorSchema } from "@/domain/comment";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string }> };

const schema = z.object({
  body: z.string().trim().min(1).max(2000),
  anchor: commentAnchorSchema.optional().nullable(),
});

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
    return NextResponse.json({ comments: await listComments(workspace.id, id) });
  } catch (error) {
    return apiError(error);
  }
}

export async function POST(request: Request, context: Context) {
  try {
    assertSameOrigin(request);
    assertCsrf(request);
    const { user, workspace } = await requireRequestAuth(request);
    const limit = await checkRateLimit(`comments:${user.id}`, 120, 60 * 60 * 1000);
    if (!limit.ok) return rateLimitResponse(limit);
    const { id } = await context.params;
    await requireArtifactPermission({
      userId: user.id,
      workspaceId: workspace.id,
      artifactId: id,
      permission: "comment",
    });
    const input = schema.parse(await request.json());
    const comment = await createComment({
      workspaceId: workspace.id,
      artifactId: id,
      authorId: user.id,
      body: input.body,
      anchor: input.anchor ?? undefined,
    });
    return NextResponse.json({ comment }, { status: 201 });
  } catch (error) {
    return apiError(error);
  }
}
