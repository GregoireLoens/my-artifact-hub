import { NextResponse } from "next/server";
import { z } from "zod";
import { assertSameOrigin } from "@/lib/auth";
import { requireRequestAuth } from "@/lib/api-auth";
import { apiError } from "@/lib/http";
import { createComment, listComments } from "@/lib/repository";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string }> };

const schema = z.object({ body: z.string().trim().min(1).max(2000) });

export async function GET(request: Request, context: Context) {
  try {
    const { workspace } = await requireRequestAuth(request);
    const { id } = await context.params;
    return NextResponse.json({ comments: await listComments(workspace.id, id) });
  } catch (error) {
    return apiError(error);
  }
}

export async function POST(request: Request, context: Context) {
  try {
    assertSameOrigin(request);
    const { user, workspace } = await requireRequestAuth(request);
    const { id } = await context.params;
    const body = schema.parse(await request.json());
    const comment = await createComment({
      workspaceId: workspace.id,
      artifactId: id,
      authorId: user.id,
      body: body.body,
    });
    return NextResponse.json({ comment }, { status: 201 });
  } catch (error) {
    return apiError(error);
  }
}
