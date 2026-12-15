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
