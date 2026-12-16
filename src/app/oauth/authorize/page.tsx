import Link from "next/link";
import { redirect } from "next/navigation";
import { optionalSession } from "@/lib/auth";
import { env, publicUrl } from "@/lib/env";
import { findOAuthClient, parseScopes, validateRedirectUri } from "@/lib/oauth";
import { csrfTokenFromCookies } from "@/lib/csrf";

export const dynamic = "force-dynamic";

type Search = Record<string, string | string[] | undefined>;

function one(value: string | string[] | undefined): string {
  return typeof value === "string" ? value : "";
}

export default async function AuthorizePage({ searchParams }: { searchParams: Promise<Search> }) {
  const params = await searchParams;
  const clientId = one(params.client_id);
  const redirectUri = one(params.redirect_uri);
  const responseType = one(params.response_type);
  const codeChallenge = one(params.code_challenge);
  const codeChallengeMethod = one(params.code_challenge_method);
  const state = one(params.state);
  const scope = one(params.scope);
  const resource = one(params.resource);
  const session = await optionalSession();
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (typeof value === "string") query.set(key, value);
  }
  const next = `/oauth/authorize?${query.toString()}`;

  if (!session) {
    redirect(`/login?next=${encodeURIComponent(next)}`);
  }

  const client = clientId ? await findOAuthClient(clientId) : null;
  const invalid =
    !client ||
    responseType !== "code" ||
    !redirectUri ||
    !codeChallenge ||
    codeChallengeMethod !== "S256" ||
    !validateRedirectUri(client, redirectUri) ||
    (resource && resource !== publicUrl("/api/mcp"));

  if (invalid) {
    return (
      <main className="shell" style={{ minHeight: "100vh", display: "grid", placeItems: "center" }}>
        <div className="panel" style={{ maxWidth: 520 }}>
          <span className="kicker">OAuth error</span>
          <h1 style={{ fontSize: "2rem" }}>Invalid authorization request.</h1>
          <p className="lede">
            The client, redirect URI, response type, PKCE method or resource does not match this
            Home Artifact instance.
          </p>
          <Link className="button" href="/">Back to Home Artifact</Link>
        </div>
      </main>
    );
  }

  const scopes = parseScopes(scope);
  const csrf = await csrfTokenFromCookies();
  const base = env().PUBLIC_BASE_URL.replace(/\/$/, "");

  return (
    <main className="shell" style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: "40px 0" }}>
      <div className="panel" style={{ width: "min(620px, 100%)" }}>
        <Link href="/" className="brand" style={{ display: "flex", width: "fit-content", marginBottom: 26 }}>
          <span className="brand-mark">HA</span>
          Home Artifact
        </Link>
        <span className="kicker">Agent authorization</span>
        <h1 style={{ fontSize: "2.2rem" }}>Connect {client.clientName}?</h1>
        <p className="lede">
          This MCP client wants to act on your behalf in <strong>{session.workspace.name}</strong>.
          It will receive a scoped token for <code>{base}/api/mcp</code>.
        </p>
        <div className="card" style={{ margin: "20px 0" }}>
          <strong>Requested scopes</strong>
          <div className="side-list" style={{ marginTop: 10 }}>
            {scopes.map((item) => (
              <div className="row" key={item}><span className="mono">{item}</span></div>
            ))}
            {scopes.length === 0 ? <p className="hint">No supported scopes were requested.</p> : null}
          </div>
        </div>
        <p className="hint">
          You can revoke this access at any time from <strong>Agents</strong>. The client never gets
          your password or session cookie.
        </p>
        <form action="/api/oauth/authorize" method="post" className="actions">
          <input type="hidden" name="_csrf" value={csrf ?? ""} />
          <input type="hidden" name="client_id" value={clientId} />
          <input type="hidden" name="redirect_uri" value={redirectUri} />
          <input type="hidden" name="response_type" value="code" />
          <input type="hidden" name="code_challenge" value={codeChallenge} />
          <input type="hidden" name="code_challenge_method" value="S256" />
          <input type="hidden" name="state" value={state} />
          <input type="hidden" name="scope" value={scopes.join(" ")} />
          <input type="hidden" name="resource" value={resource} />
          <button className="button" type="submit" name="decision" value="approve">
            Approve access
          </button>
          <button className="button secondary" type="submit" name="decision" value="deny">
            Deny
          </button>
        </form>
      </div>
    </main>
  );
}
