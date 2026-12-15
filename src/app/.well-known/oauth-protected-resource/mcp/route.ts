import { NextResponse } from "next/server";
import { env, publicUrl } from "@/lib/env";
import { OAUTH_DEFAULT_SCOPES } from "@/lib/oauth";

export const runtime = "nodejs";

export async function GET() {
  return NextResponse.json({
    resource: publicUrl("/api/mcp"),
    authorization_servers: [env().PUBLIC_BASE_URL.replace(/\/$/, "")],
    scopes_supported: OAUTH_DEFAULT_SCOPES,
    bearer_methods_supported: ["header"],
  });
}
