import { NextResponse } from "next/server";
import { z } from "zod";
import { assertSameOrigin, setActiveWorkspace } from "@/lib/auth";
import { requireRequestAuth } from "@/lib/api-auth";
import { apiError } from "@/lib/http";
import { createWorkspace, listWorkspaces } from "@/lib/repository";
import { assertCsrf } from "@/lib/csrf";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const schema = z.object({ name: z.string().trim().min(2).max(100) });

export async function GET(request: Request) {
  try {
    const { user } = await requireRequestAuth(request);
    return NextResponse.json({ workspaces: await listWorkspaces(user.id) });
  } catch (error) {
    return apiError(error);
  }
}

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    assertCsrf(request);
    const { user } = await requireRequestAuth(request);
    const body = schema.parse(await request.json());
    const workspace = await createWorkspace({ name: body.name, ownerId: user.id });
    await setActiveWorkspace(workspace.id);
    return NextResponse.json({ workspace }, { status: 201 });
  } catch (error) {
    return apiError(error);
  }
}
