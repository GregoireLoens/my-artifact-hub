"use client";

import { apiFetch } from "@/lib/client";

import { useState } from "react";

type Connection = {
  id: string;
  clientId: string;
  clientName: string;
  scopes: unknown;
  createdAt: string;
  revokedAt: string | null;
};

export function OAuthConnectionsPanel({ initialConnections }: { initialConnections: Connection[] }) {
  const [connections, setConnections] = useState(initialConnections);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function revoke(id: string) {
    setBusy(id);
    setError(null);
    try {
      const response = await apiFetch(`/api/oauth/connections/${id}`, { method: "DELETE" });
      if (!response.ok) {
        const data = await response.json();
        setError(data?.error?.message ?? "Could not revoke the connection.");
        return;
      }
      setConnections((current) =>
        current.map((connection) =>
          connection.id === id ? { ...connection, revokedAt: new Date().toISOString() } : connection,
        ),
      );
    } catch {
      setError("Network error. Try again.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="panel">
      <h2>Authorized agents (OAuth)</h2>
      <p className="hint" style={{ marginTop: 0 }}>
        These are MCP clients that completed the OAuth consent flow. Access tokens are not shown.
      </p>
      {error ? <div className="error">{error}</div> : null}
      <div className="side-list">
        {connections.map((connection) => (
          <div className="row" key={connection.id}>
            <div>
              <strong>{connection.clientName}</strong>
              <div className="hint mono">{connection.clientId}</div>
              <div className="hint">
                {Array.isArray(connection.scopes) ? connection.scopes.join(" ") : "scoped access"}
              </div>
            </div>
            <div className="actions">
              <span className="badge">{connection.revokedAt ? "Revoked" : "Active"}</span>
              {!connection.revokedAt ? (
                <button
                  className="button small ghost"
                  type="button"
                  onClick={() => revoke(connection.id)}
                  disabled={busy === connection.id}
                >
                  {busy === connection.id ? "Revoking…" : "Revoke"}
                </button>
              ) : null}
            </div>
          </div>
        ))}
        {connections.length === 0 ? <p className="hint">No OAuth connections yet.</p> : null}
      </div>
    </div>
  );
}
