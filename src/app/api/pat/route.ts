import { NextResponse } from "next/server";
import { z } from "zod";
import { assertSameOrigin } from "@/lib/auth";
import { requireRequestAuth } from "@/lib/api-auth";
import { apiError } from "@/lib/http";
import { createPat, listPats } from "@/lib/repository";
import { assertCsrf } from "@/lib/csrf";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const schema = z.object({
  name: z.string().trim().min(1).max(80).default("MCP agent"),
});

export async function GET(request: Request) {
  try {
    const { user } = await requireRequestAuth(request);
    return NextResponse.json({ tokens: await listPats(user.id) });
  } catch (error) {
    return apiError(error);
  }
}

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    assertCsrf(request);
    const { user, workspace } = await requireRequestAuth(request);
    const body = schema.parse(await request.json().catch(() => ({})));
    const token = await createPat({
      userId: user.id,
      workspaceId: workspace.id,
      name: body.name,
    });
    return NextResponse.json(
      {
        token: token.token,
        id: token.id,
        hint: token.hint,
      },
      { status: 201 },
    );
  } catch (error) {
    return apiError(error);
  }
}
