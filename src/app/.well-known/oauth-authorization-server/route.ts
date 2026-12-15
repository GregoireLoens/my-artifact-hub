import { NextResponse } from "next/server";
import { env } from "@/lib/env";
import { OAUTH_DEFAULT_SCOPES } from "@/lib/oauth";

export const runtime = "nodejs";

export async function GET() {
  const base = env().PUBLIC_BASE_URL.replace(/\/$/, "");
  return NextResponse.json({
    issuer: base,
    authorization_endpoint: `${base}/oauth/authorize`,
    token_endpoint: `${base}/oauth/token`,
    registration_endpoint: `${base}/oauth/register`,
    revocation_endpoint: `${base}/oauth/revoke`,
    scopes_supported: OAUTH_DEFAULT_SCOPES,
    response_types_supported: ["code"],
    grant_types_supported: ["authorization_code", "refresh_token"],
    code_challenge_methods_supported: ["S256"],
    token_endpoint_auth_methods_supported: ["none"],
    service_documentation: `${base}/settings`,
  });
}
