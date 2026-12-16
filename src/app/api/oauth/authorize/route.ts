import { NextResponse } from "next/server";
import { assertSameOrigin, optionalSession } from "@/lib/auth";
import { publicUrl } from "@/lib/env";
import { assertCsrf } from "@/lib/csrf";
import {
  createAuthorizationCode,
  findOAuthClient,
  parseScopes,
  validateRedirectUri,
} from "@/lib/oauth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function append(uri: string, values: Record<string, string>): string {
  const url = new URL(uri);
  for (const [key, value] of Object.entries(values)) {
    if (value) url.searchParams.set(key, value);
  }
  return url.toString();
}

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const form = await request.formData();
    assertCsrf(request, String(form.get("_csrf") ?? ""));
    const session = await optionalSession();
    if (!session) {
      return NextResponse.redirect(publicUrl("/login"), 303);
    }
    const clientId = String(form.get("client_id") ?? "");
    const redirectUri = String(form.get("redirect_uri") ?? "");
    const state = String(form.get("state") ?? "");
    const decision = String(form.get("decision") ?? "");
    const codeChallenge = String(form.get("code_challenge") ?? "");
    const responseType = String(form.get("response_type") ?? "");
    const resource = String(form.get("resource") ?? "");
    const scope = String(form.get("scope") ?? "");
    const client = clientId ? await findOAuthClient(clientId) : null;

    if (
      !client ||
      responseType !== "code" ||
      !codeChallenge ||
      !redirectUri ||
      !validateRedirectUri(client, redirectUri) ||
      (resource && resource !== publicUrl("/api/mcp"))
    ) {
      return NextResponse.json(
        { error: "invalid_request", error_description: "Invalid authorization request" },
        { status: 400 },
      );
    }

    if (decision !== "approve") {
      return NextResponse.redirect(
        append(redirectUri, { error: "access_denied", state }),
        303,
      );
    }

    const code = await createAuthorizationCode({
      clientId,
      userId: session.user.id,
      workspaceId: session.workspace.id,
      redirectUri,
      codeChallenge,
      scopes: parseScopes(scope),
    });
    return NextResponse.redirect(append(redirectUri, { code, state }), 303);
  } catch {
    return NextResponse.redirect(`${publicUrl("/")}?oauth_error=1`, 303);
  }
}
