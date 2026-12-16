import { checkRateLimit, rateLimitResponse } from "@/lib/rate-limit";
import { NextResponse } from "next/server";
import { z } from "zod";
import { assertSameOrigin } from "@/lib/auth";
import { requireRequestAuth } from "@/lib/api-auth";
import { apiError } from "@/lib/http";
import { createWorkspaceInvitation, getMembership, listWorkspaceInvitations } from "@/lib/repository";
import { publicUrl } from "@/lib/env";
import { assertCsrf } from "@/lib/csrf";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string }> };
const schema = z.object({
  email: z.string().trim().email().max(320),
  role: z.enum(["admin", "member"]).default("member"),
});

export async function GET(request: Request, context: Context) {
  try {
    const { user, workspace } = await requireRequestAuth(request);
    const { id } = await context.params;
    if (id !== workspace.id) {
      return NextResponse.json({ error: { code: "forbidden" } }, { status: 403 });
    }
    const membership = await getMembership(user.id, workspace.id);
    if (!membership || !["owner", "admin"].includes(membership.role)) {
      return NextResponse.json({ error: { code: "forbidden" } }, { status: 403 });
    }
    return NextResponse.json({ invitations: await listWorkspaceInvitations(workspace.id) });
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
    if (id !== workspace.id) {
      return NextResponse.json({ error: { code: "forbidden" } }, { status: 403 });
    }
    const membership = await getMembership(user.id, workspace.id);
    if (!membership || !["owner", "admin"].includes(membership.role)) {
      return NextResponse.json({ error: { code: "forbidden" } }, { status: 403 });
    }
    const limit = await checkRateLimit(`invites:${user.id}`, 30, 60 * 60 * 1000);
    if (!limit.ok) return rateLimitResponse(limit);
    const body = schema.parse(await request.json());
    const invitation = await createWorkspaceInvitation({
      workspaceId: workspace.id,
      email: body.email,
      role: body.role,
      invitedBy: user.id,
    });
    return NextResponse.json(
      {
        invitation: {
          id: invitation.id,
          url: publicUrl(`/invite/${invitation.token}`),
          expiresIn: "7 days",
        },
      },
      { status: 201 },
    );
  } catch (error) {
    return apiError(error);
  }
}
