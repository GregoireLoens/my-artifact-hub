import { checkRateLimit, getClientKey, rateLimitResponse } from "@/lib/rate-limit";
import { NextResponse } from "next/server";
import { consumeAuthorizationCode, issueOAuthTokens, refreshOAuthToken } from "@/lib/oauth";
import { apiError } from "@/lib/http";

export const runtime = "nodejs";

function oauthError(error: string, description: string, status = 400) {
  return NextResponse.json(
    { error, error_description: description },
    { status, headers: { "cache-control": "no-store" } },
  );
}

export async function POST(request: Request) {
  try {
    const limit = await checkRateLimit(`oauth-token:${getClientKey(request)}`, 60, 60 * 1000);
    if (!limit.ok) return rateLimitResponse(limit);
    const contentType = request.headers.get("content-type") ?? "";
    if (!contentType.includes("application/x-www-form-urlencoded")) {
      return oauthError("invalid_request", "Expected form-encoded body");
    }
    const form = await request.formData();
    const grantType = String(form.get("grant_type") ?? "");
    const clientId = String(form.get("client_id") ?? "");

    if (grantType === "authorization_code") {
      const code = String(form.get("code") ?? "");
      const redirectUri = String(form.get("redirect_uri") ?? "");
      const codeVerifier = String(form.get("code_verifier") ?? "");
      if (!code || !clientId || !redirectUri || !codeVerifier) {
        return oauthError("invalid_request", "Missing authorization code parameters");
      }
      const grant = await consumeAuthorizationCode({
        code,
        clientId,
        redirectUri,
        codeVerifier,
      });
      const tokens = await issueOAuthTokens({ clientId, ...grant });
      return NextResponse.json(
        {
          access_token: tokens.accessToken,
          token_type: "Bearer",
          expires_in: tokens.expiresIn,
          refresh_token: tokens.refreshToken,
          scope: grant.scopes.join(" "),
        },
        { headers: { "cache-control": "no-store" } },
      );
    }

    if (grantType === "refresh_token") {
      const refreshToken = String(form.get("refresh_token") ?? "");
      if (!clientId || !refreshToken) {
        return oauthError("invalid_request", "Missing refresh parameters");
      }
      const tokens = await refreshOAuthToken({ refreshToken, clientId });
      return NextResponse.json(
        {
          access_token: tokens.accessToken,
          token_type: "Bearer",
          expires_in: tokens.expiresIn,
          refresh_token: tokens.refreshToken,
          scope: tokens.scopes.join(" "),
        },
        { headers: { "cache-control": "no-store" } },
      );
    }

    return oauthError("unsupported_grant_type", "Only authorization_code and refresh_token are supported");
  } catch (error) {
    if (error instanceof Error && error.name === "UnauthorizedError") {
      return oauthError("invalid_grant", error.message);
    }
    return apiError(error);
  }
}
