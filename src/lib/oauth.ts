import { and, eq, isNull, or } from "drizzle-orm";
import { getDb } from "@/db";
import { oauthClients, oauthCodes, oauthTokens, users, workspaces } from "@/db/schema";
import { pkceChallenge, randomToken, sha256 } from "@/lib/crypto";
import { NotFoundError, UnauthorizedError } from "@/lib/repository";

export const OAUTH_DEFAULT_SCOPES = [
  "artifacts:read",
  "artifacts:create",
  "artifacts:update",
  "artifacts:publish",
  "comments:read",
  "comments:write",
];
export const OAUTH_ALLOWED_SCOPES = new Set(OAUTH_DEFAULT_SCOPES);

export function parseScopes(value: string | null | undefined): string[] {
  const requested = (value ?? OAUTH_DEFAULT_SCOPES.join(" ")).split(/\s+/).filter(Boolean);
  return [...new Set(requested)].filter((scope) => OAUTH_ALLOWED_SCOPES.has(scope));
}

export async function findOAuthClient(clientId: string) {
  const db = getDb();
  const rows = await db
    .select()
    .from(oauthClients)
    .where(eq(oauthClients.clientId, clientId))
    .limit(1);
  return rows[0] ?? null;
}

export async function registerOAuthClient(input: {
  clientName: string;
  redirectUris: string[];
}): Promise<{ clientId: string; clientName: string; redirectUris: string[] }> {
  if (!input.clientName.trim()) throw new NotFoundError("Client name is required");
  if (input.redirectUris.length === 0 || input.redirectUris.length > 10) {
    throw new NotFoundError("At least one redirect URI is required");
  }
  for (const uri of input.redirectUris) {
    let url: URL;
    try {
      url = new URL(uri);
    } catch {
      throw new NotFoundError(`Invalid redirect URI: ${uri}`);
    }
    if (url.protocol !== "https:" && url.hostname !== "localhost" && url.hostname !== "127.0.0.1") {
      throw new NotFoundError("Redirect URIs must use HTTPS or localhost");
    }
  }
  const db = getDb();
  const clientId = randomToken("ha_client_");
  const [row] = await db
    .insert(oauthClients)
    .values({
      clientId,
      clientName: input.clientName.trim().slice(0, 120),
      redirectUris: input.redirectUris,
    })
    .returning();
  return {
    clientId: row.clientId,
    clientName: row.clientName,
    redirectUris: row.redirectUris as string[],
  };
}

export function validateRedirectUri(client: { redirectUris: unknown }, redirectUri: string): boolean {
  const allowed = Array.isArray(client.redirectUris)
    ? client.redirectUris.filter((uri): uri is string => typeof uri === "string")
    : [];
  return allowed.includes(redirectUri);
}

export async function createAuthorizationCode(input: {
  clientId: string;
  userId: string;
  workspaceId: string;
  redirectUri: string;
  codeChallenge: string;
  scopes: string[];
}): Promise<string> {
  const db = getDb();
  const code = randomToken("ha_code_");
  await db.insert(oauthCodes).values({
    codeHash: sha256(code),
    clientId: input.clientId,
    userId: input.userId,
    workspaceId: input.workspaceId,
    redirectUri: input.redirectUri,
    codeChallenge: input.codeChallenge,
    scopes: input.scopes,
    expiresAt: new Date(Date.now() + 1000 * 60 * 10),
  });
  return code;
}

export async function consumeAuthorizationCode(input: {
  code: string;
  clientId: string;
  redirectUri: string;
  codeVerifier: string;
}): Promise<{ userId: string; workspaceId: string; scopes: string[] }> {
  const db = getDb();
  return db.transaction(async (tx) => {
    const rows = await tx
      .select()
      .from(oauthCodes)
      .where(eq(oauthCodes.codeHash, sha256(input.code)))
      .for("update")
      .limit(1);
    const row = rows[0];
    if (!row || row.usedAt || row.expiresAt <= new Date()) {
      throw new UnauthorizedError("Invalid or expired authorization code");
    }
    if (row.clientId !== input.clientId || row.redirectUri !== input.redirectUri) {
      throw new UnauthorizedError("Authorization code does not match the client");
    }
    if (pkceChallenge(input.codeVerifier) !== row.codeChallenge) {
      throw new UnauthorizedError("PKCE verification failed");
    }
    await tx.update(oauthCodes).set({ usedAt: new Date() }).where(eq(oauthCodes.id, row.id));
    return {
      userId: row.userId,
      workspaceId: row.workspaceId,
      scopes: Array.isArray(row.scopes) ? (row.scopes as string[]) : [],
    };
  });
}

export async function issueOAuthTokens(input: {
  clientId: string;
  userId: string;
  workspaceId: string;
  scopes: string[];
}): Promise<{
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}> {
  const db = getDb();
  const accessToken = randomToken("ha_oat_");
  const refreshToken = randomToken("ha_ort_");
  const accessExpiresAt = new Date(Date.now() + 1000 * 60 * 60);
  const refreshExpiresAt = new Date(Date.now() + 1000 * 60 * 60 * 24 * 30);
  await db.insert(oauthTokens).values({
    accessTokenHash: sha256(accessToken),
    refreshTokenHash: sha256(refreshToken),
    clientId: input.clientId,
    userId: input.userId,
    workspaceId: input.workspaceId,
    scopes: input.scopes,
    accessExpiresAt,
    refreshExpiresAt,
  });
  return {
    accessToken,
    refreshToken,
    expiresIn: Math.floor((accessExpiresAt.getTime() - Date.now()) / 1000),
  };
}

export async function authenticateOAuthToken(token: string) {
  if (!token.startsWith("ha_oat_")) return null;
  const db = getDb();
  const rows = await db
    .select({ oauth: oauthTokens, user: users, workspace: workspaces })
    .from(oauthTokens)
    .innerJoin(users, eq(oauthTokens.userId, users.id))
    .innerJoin(workspaces, eq(oauthTokens.workspaceId, workspaces.id))
    .where(eq(oauthTokens.accessTokenHash, sha256(token)))
    .limit(1);
  const row = rows[0];
  if (!row || row.oauth.revokedAt || row.oauth.accessExpiresAt <= new Date()) return null;
  const scopes = Array.isArray(row.oauth.scopes)
    ? row.oauth.scopes.filter((scope): scope is string => typeof scope === "string")
    : [];
  return {
    user: row.user,
    workspace: row.workspace,
    scopes,
    clientId: row.oauth.clientId,
    tokenId: row.oauth.id,
  };
}

export async function refreshOAuthToken(input: {
  refreshToken: string;
  clientId: string;
}): Promise<{ accessToken: string; refreshToken: string; expiresIn: number; scopes: string[] }> {
  const db = getDb();
  return db.transaction(async (tx) => {
    const rows = await tx
      .select()
      .from(oauthTokens)
      .where(
        and(
          eq(oauthTokens.refreshTokenHash, sha256(input.refreshToken)),
          eq(oauthTokens.clientId, input.clientId),
          isNull(oauthTokens.revokedAt),
        ),
      )
      .for("update")
      .limit(1);
    const row = rows[0];
    if (!row || row.refreshExpiresAt <= new Date()) {
      throw new UnauthorizedError("Invalid or expired refresh token");
    }
    const accessToken = randomToken("ha_oat_");
    const refreshToken = randomToken("ha_ort_");
    const accessExpiresAt = new Date(Date.now() + 1000 * 60 * 60);
    const refreshExpiresAt = new Date(Date.now() + 1000 * 60 * 60 * 24 * 30);
    await tx
      .update(oauthTokens)
      .set({
        accessTokenHash: sha256(accessToken),
        refreshTokenHash: sha256(refreshToken),
        accessExpiresAt,
        refreshExpiresAt,
      })
      .where(eq(oauthTokens.id, row.id));
    return {
      accessToken,
      refreshToken,
      expiresIn: Math.floor((accessExpiresAt.getTime() - Date.now()) / 1000),
      scopes: Array.isArray(row.scopes) ? (row.scopes as string[]) : [],
    };
  });
}

export async function listOAuthConnections(userId: string) {
  const db = getDb();
  return db
    .select({
      id: oauthTokens.id,
      clientId: oauthTokens.clientId,
      clientName: oauthClients.clientName,
      scopes: oauthTokens.scopes,
      createdAt: oauthTokens.createdAt,
      accessExpiresAt: oauthTokens.accessExpiresAt,
      revokedAt: oauthTokens.revokedAt,
    })
    .from(oauthTokens)
    .innerJoin(oauthClients, eq(oauthTokens.clientId, oauthClients.clientId))
    .where(eq(oauthTokens.userId, userId))
    .orderBy(oauthTokens.createdAt);
}

export async function revokeOAuthConnection(userId: string, id: string): Promise<void> {
  const db = getDb();
  await db
    .update(oauthTokens)
    .set({ revokedAt: new Date() })
    .where(and(eq(oauthTokens.id, id), eq(oauthTokens.userId, userId)));
}

export async function revokeOAuthToken(token: string): Promise<void> {
  const db = getDb();
  const hash = sha256(token);
  await db
    .update(oauthTokens)
    .set({ revokedAt: new Date() })
    .where(
      and(
        or(eq(oauthTokens.accessTokenHash, hash), eq(oauthTokens.refreshTokenHash, hash)),
        isNull(oauthTokens.revokedAt),
      ),
    );
}
