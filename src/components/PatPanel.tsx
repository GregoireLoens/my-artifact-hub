"use client";

import { apiFetch } from "@/lib/client";

import { useEffect, useState } from "react";

type Pat = {
  id: string;
  name: string;
  tokenHint: string;
  scopes: unknown;
  lastUsedAt: string | null;
  createdAt: string;
  revokedAt: string | null;
};

export function PatPanel({ initialTokens }: { initialTokens: Pat[] }) {
  const [tokens, setTokens] = useState(initialTokens);
  const [name, setName] = useState("My MCP agent");
  const [rawToken, setRawToken] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [endpoint, setEndpoint] = useState("/api/mcp");

  useEffect(() => {
    setEndpoint(`${window.location.origin}/api/mcp`);
  }, []);

  async function create(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    setRawToken(null);
    try {
      const response = await apiFetch("/api/pat", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data?.error?.message ?? "Could not create the token.");
        return;
      }
      setRawToken(data.token);
      setTokens((current) => [
        {
          id: data.id,
          name: name.trim() || "MCP agent",
          tokenHint: data.hint,
          scopes: [
            "artifacts:read",
            "artifacts:create",
            "artifacts:update",
            "artifacts:publish",
            "comments:read",
            "comments:write",
          ],
          lastUsedAt: null,
          createdAt: new Date().toISOString(),
          revokedAt: null,
        },
        ...current,
      ]);
    } catch {
      setError("Network error. Try again.");
    } finally {
      setBusy(false);
    }
  }

  async function revoke(id: string) {
    setBusy(true);
    setError(null);
    try {
      const response = await apiFetch(`/api/pat/${id}`, { method: "DELETE" });
      if (!response.ok) {
        const data = await response.json();
        setError(data?.error?.message ?? "Could not revoke the token.");
        return;
      }
      setTokens((current) =>
        current.map((token) =>
          token.id === id ? { ...token, revokedAt: new Date().toISOString() } : token,
        ),
      );
    } catch {
      setError("Network error. Try again.");
    } finally {
      setBusy(false);
    }
  }

  async function copy() {
    if (!rawToken) return;
    try {
      await navigator.clipboard.writeText(rawToken);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setError("Could not copy. Select the token and copy it manually.");
    }
  }

  return (
    <div className="stack">
      <div className="panel">
        <div className="inline" style={{ justifyContent: "space-between" }}>
          <div>
            <h2>Agent access</h2>
            <p className="hint" style={{ margin: 0 }}>
              Home Artifact has no chat console. Agents connect through MCP with a personal access token.
            </p>
          </div>
          <span className="badge accent">MCP only</span>
        </div>
        <div className="divider" />
        <div className="field">
          <label>MCP endpoint</label>
          <input className="input mono" readOnly value={endpoint} />
        </div>
        <div className="field">
          <label>Authorization header</label>
          <input className="input mono" readOnly value="Authorization: Bearer ha_pat_…" />
        </div>
        <p className="hint">
          Use this endpoint from Claude Code, Cursor, OpenCode, or any MCP client that supports
          Streamable HTTP and custom headers.
        </p>
      </div>

      <div className="panel">
        <h2>Create a token</h2>
        <form className="form" onSubmit={create}>
          <div className="field">
            <label htmlFor="token-name">Token name</label>
            <input
              className="input"
              id="token-name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              maxLength={80}
              required
            />
          </div>
          <button className="button" type="submit" disabled={busy}>
            {busy ? "Creating…" : "Create token"}
          </button>
        </form>
        {rawToken ? (
          <div className="share-panel" style={{ marginTop: 14 }}>
            <strong>Copy this token now. It will not be shown again.</strong>
            <div className="share-url">
              <input className="input mono" readOnly value={rawToken} onFocus={(event) => event.currentTarget.select()} />
              <button className="button small secondary" type="button" onClick={copy}>
                {copied ? "Copied" : "Copy"}
              </button>
            </div>
          </div>
        ) : null}
        {error ? <div className="error" style={{ marginTop: 12 }}>{error}</div> : null}
      </div>

      <div className="panel">
        <h2>Active tokens</h2>
        <div className="side-list">
          {tokens.map((token) => (
            <div className="row" key={token.id}>
              <div>
                <strong>{token.name}</strong>
                <div className="hint mono">{token.tokenHint}</div>
              </div>
              <div className="actions">
                <span className="badge">{token.revokedAt ? "Revoked" : "Active"}</span>
                {!token.revokedAt ? (
                  <button className="button small ghost" type="button" onClick={() => revoke(token.id)} disabled={busy}>
                    Revoke
                  </button>
                ) : null}
              </div>
            </div>
          ))}
          {tokens.length === 0 ? <p className="hint">No tokens yet.</p> : null}
        </div>
      </div>

      <div className="panel">
        <h2>Minimal MCP test</h2>
        <pre className="mono" style={{ overflow: "auto", padding: 14, background: "#232925", color: "#f8f4ea", borderRadius: 10 }}>
{`curl -s ${endpoint} \\
  -H "Authorization: Bearer $HOME_ARTIFACT_TOKEN" \\
  -H "Content-Type: application/json" \\
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list","params":{}}'`}
        </pre>
      </div>
    </div>
  );
}
