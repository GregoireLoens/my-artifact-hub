import { checkRateLimit, getClientKey, rateLimitResponse } from "@/lib/rate-limit";
import { env } from "@/lib/env";
import { NextResponse } from "next/server";
import { z } from "zod";
import { apiError } from "@/lib/http";
import { registerOAuthClient } from "@/lib/oauth";

export const runtime = "nodejs";

const schema = z.object({
  client_name: z.string().trim().min(1).max(120),
  redirect_uris: z.array(z.string()).min(1).max(10),
});

export async function POST(request: Request) {
  try {
    const limit = await checkRateLimit(`oauth-register:${getClientKey(request)}`, 20, 60 * 1000);
    if (!limit.ok) return rateLimitResponse(limit);
    const config = env();
    if (!config.OAUTH_DCR_ENABLED) {
      return NextResponse.json(
        { error: "access_denied", error_description: "Dynamic client registration is disabled." },
        { status: 403 },
      );
    }
    if (
      config.OAUTH_DCR_TOKEN &&
      request.headers.get("authorization") !== `Bearer ${config.OAUTH_DCR_TOKEN}`
    ) {
      return NextResponse.json(
        { error: "invalid_token", error_description: "DCR registration token required." },
        { status: 401 },
      );
    }
    const body = schema.parse(await request.json());
    const client = await registerOAuthClient({
      clientName: body.client_name,
      redirectUris: body.redirect_uris,
    });
    return NextResponse.json(
      {
        client_id: client.clientId,
        client_name: client.clientName,
        redirect_uris: client.redirectUris,
        token_endpoint_auth_method: "none",
        grant_types: ["authorization_code", "refresh_token"],
        response_types: ["code"],
      },
      { status: 201 },
    );
  } catch (error) {
    return apiError(error);
  }
}
