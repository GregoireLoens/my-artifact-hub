import { NextResponse } from "next/server";
import { assertSameOrigin, optionalSession, setActiveWorkspace } from "@/lib/auth";
import { acceptWorkspaceInvitation } from "@/lib/repository";
import { publicUrl } from "@/lib/env";
import { assertCsrf } from "@/lib/csrf";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Context = { params: Promise<{ token: string }> };

export async function POST(request: Request, context: Context) {
  try {
    assertSameOrigin(request);
    const form = await request.formData().catch(() => null);
    assertCsrf(request, form ? String(form.get("_csrf") ?? "") : null);
    const session = await optionalSession();
    if (!session) {
      return NextResponse.redirect(publicUrl("/login"), 303);
    }
    const { token } = await context.params;
    const workspace = await acceptWorkspaceInvitation({ token, userId: session.user.id });
    await setActiveWorkspace(workspace.id);
    return NextResponse.redirect(publicUrl("/"), 303);
  } catch {
    return NextResponse.redirect(publicUrl("/?invite_error=1"), 303);
  }
}
