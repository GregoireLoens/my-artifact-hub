import { createHash, randomBytes } from "node:crypto";
import { test, expect } from "@playwright/test";
import { registerUser } from "./helpers";

test("OAuth 2.1 discovery, DCR, PKCE consent and MCP access", async ({ page, context, request }) => {
  await registerUser(page);
  const base = process.env.E2E_BASE_URL ?? "http://localhost:3000";
  const cookies = await context.cookies();
  const cookieHeader = cookies.map((cookie) => `${cookie.name}=${cookie.value}`).join("; ");
  const csrf = cookies.find((cookie) => cookie.name === "ha_csrf")?.value ?? "";

  const metadata = await request.get(`${base}/.well-known/oauth-protected-resource`);
  expect(metadata.ok()).toBeTruthy();
  expect((await metadata.json()).resource).toBe(`${base}/api/mcp`);

  const registration = await request.post(`${base}/oauth/register`, {
    data: { client_name: "Playwright OAuth", redirect_uris: [`${base}/`] },
  });
  expect(registration.status()).toBe(201);
  const client = await registration.json();

  const verifier = randomBytes(48).toString("base64url");
  const challenge = createHash("sha256").update(verifier).digest("base64url");
  const params = {
    client_id: client.client_id,
    redirect_uri: `${base}/`,
    response_type: "code",
    code_challenge: challenge,
    code_challenge_method: "S256",
    state: "e2e-state",
    scope: "artifacts:read artifacts:create artifacts:update artifacts:publish comments:read comments:write",
    resource: `${base}/api/mcp`,
  };

  const consent = await request.get(`${base}/oauth/authorize?${new URLSearchParams(params)}`, {
    headers: { Cookie: cookieHeader },
  });
  expect(consent.status()).toBe(200);
  expect(await consent.text()).toContain("Approve access");

  const approved = await request.post(`${base}/api/oauth/authorize`, {
    headers: { Cookie: cookieHeader, Origin: base },
    form: { ...params, decision: "approve", _csrf: csrf },
    maxRedirects: 0,
  });
  expect(approved.status()).toBe(303);
  const location = approved.headers().location;
  const code = new URL(location).searchParams.get("code");
  expect(code).toBeTruthy();

  const tokenResponse = await request.post(`${base}/oauth/token`, {
    form: {
      grant_type: "authorization_code",
      client_id: client.client_id,
      code: code!,
      redirect_uri: `${base}/`,
      code_verifier: verifier,
    },
  });
  expect(tokenResponse.ok()).toBeTruthy();
  const token = await tokenResponse.json();
  expect(token.access_token).toMatch(/^ha_oat_/);

  const mcp = await request.post(`${base}/api/mcp`, {
    headers: {
      Authorization: `Bearer ${token.access_token}`,
      Accept: "application/json, text/event-stream",
    },
    data: { jsonrpc: "2.0", id: 1, method: "tools/list", params: {} },
  });
  expect(mcp.ok()).toBeTruthy();
  const tools = (await mcp.json()).result.tools.map((tool: { name: string }) => tool.name);
  expect(tools).toContain("artifact_create");
  expect(tools).toContain("artifact_comment_create");

  const created = await request.post(`${base}/api/mcp`, {
    headers: {
      Authorization: `Bearer ${token.access_token}`,
      Accept: "application/json, text/event-stream",
    },
    data: {
      jsonrpc: "2.0",
      id: 2,
      method: "tools/call",
      params: {
        name: "artifact_create",
        arguments: {
          type: "doc",
          title: "OAuth MCP probe",
          content: { kind: "doc", markdown: "# Created through OAuth" },
        },
      },
    },
  });
  expect(created.ok()).toBeTruthy();
  const createdBody = await created.json();
  expect(createdBody.result.isError).toBeFalsy();
  expect(createdBody.result.structuredContent.artifact.id).toBeTruthy();
});
