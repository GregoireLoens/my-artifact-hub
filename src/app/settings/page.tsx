import Link from "next/link";
import { AppHeader } from "@/components/AppHeader";
import { PatPanel } from "@/components/PatPanel";
import { OAuthConnectionsPanel } from "@/components/OAuthConnectionsPanel";
import { PasswordPanel } from "@/components/PasswordPanel";
import { requireSession } from "@/lib/auth";
import { listPats } from "@/lib/repository";
import { listOAuthConnections } from "@/lib/oauth";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const { user, workspace } = await requireSession();
  const [tokens, connections] = await Promise.all([listPats(user.id), listOAuthConnections(user.id)]);
  return (
    <>
      <AppHeader user={user} workspace={workspace} />
      <main className="shell page">
        <Link href="/" className="muted">← Library</Link>
        <span className="kicker" style={{ display: "block", marginTop: 26 }}>Settings</span>
        <h1>Agent access.</h1>
        <p className="lede">
          Home Artifact is MCP-only for agents. Create a token, point your MCP client at the endpoint,
          and let the agent create and update artifacts.
        </p>
        <div style={{ marginTop: 24 }}>
          <PatPanel
            initialTokens={tokens.map((token) => ({
              id: token.id,
              name: token.name,
              tokenHint: token.tokenHint,
              scopes: token.scopes,
              lastUsedAt: token.lastUsedAt?.toISOString() ?? null,
              createdAt: token.createdAt.toISOString(),
              revokedAt: token.revokedAt?.toISOString() ?? null,
            }))}
          />
          <div style={{ marginTop: 18 }}>
            <PasswordPanel />
          </div>
          <div style={{ marginTop: 18 }}>
            <OAuthConnectionsPanel
              initialConnections={connections.map((connection) => ({
                id: connection.id,
                clientId: connection.clientId,
                clientName: connection.clientName,
                scopes: connection.scopes,
                createdAt: connection.createdAt.toISOString(),
                revokedAt: connection.revokedAt?.toISOString() ?? null,
              }))}
            />
          </div>
        </div>
      </main>
    </>
  );
}
