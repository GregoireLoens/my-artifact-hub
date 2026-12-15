"use client";

import { useState } from "react";

type Share = {
  id: string;
  versionMode: string;
  version: number | null;
  createdAt: string;
  revokedAt: string | null;
};

export function SharePanel({
  artifactId,
  initialShares,
}: {
  artifactId: string;
  initialShares: Share[];
}) {
  const [shares, setShares] = useState(initialShares);
  const [mode, setMode] = useState<"live" | "snapshot">("live");
  const [url, setUrl] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  async function createShare() {
    setBusy(true);
    setError(null);
    setCopied(false);
    try {
      const response = await fetch(`/api/artifacts/${artifactId}/share`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ versionMode: mode }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data?.error?.message ?? "Could not create the link.");
        return;
      }
      setUrl(data.share.url);
      setShares((current) => [
        {
          id: data.share.id,
          versionMode: data.share.mode,
          version: null,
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

  async function revoke(shareId: string) {
    setBusy(true);
    setError(null);
    try {
      const response = await fetch(`/api/shares/${shareId}`, { method: "DELETE" });
      if (!response.ok) {
        const data = await response.json();
        setError(data?.error?.message ?? "Could not revoke the link.");
        return;
      }
      setShares((current) =>
        current.map((share) =>
          share.id === shareId ? { ...share, revokedAt: new Date().toISOString() } : share,
        ),
      );
      if (url) setUrl(null);
    } catch {
      setError("Network error. Try again.");
    } finally {
      setBusy(false);
    }
  }

  async function copy() {
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setError("Could not copy. Select the URL and copy it manually.");
    }
  }

  return (
    <section className="share-panel" aria-label="Share artifact">
      <div className="inline" style={{ justifyContent: "space-between" }}>
        <strong>Share a read-only link</strong>
        <span className="badge">Unlisted</span>
      </div>
      <p className="hint" style={{ margin: 0 }}>
        Anyone with the link can read this artifact. There is no public directory, and search engines
        are excluded by default. The raw link is shown only once.
      </p>
      <div className="actions">
        <select
          className="select"
          value={mode}
          onChange={(event) => setMode(event.target.value as "live" | "snapshot")}
          aria-label="Link mode"
          style={{ width: "auto" }}
        >
          <option value="live">Live: current version</option>
          <option value="snapshot">Snapshot: current version frozen</option>
        </select>
        <button className="button small" type="button" onClick={createShare} disabled={busy}>
          {busy ? "Working…" : "Create link"}
        </button>
      </div>
      {url ? (
        <div className="share-url">
          <input className="input" readOnly value={url} aria-label="Public share URL" onFocus={(event) => event.currentTarget.select()} />
          <button className="button small secondary" type="button" onClick={copy}>
            {copied ? "Copied" : "Copy"}
          </button>
        </div>
      ) : null}
      {error ? <div className="error">{error}</div> : null}
      <div className="side-list">
        {shares.map((share) => (
          <div className="row" key={share.id}>
            <span>
              {share.versionMode === "snapshot" ? "Snapshot" : "Live"} ·{" "}
              {share.revokedAt ? "Revoked" : "Active"}
            </span>
            {!share.revokedAt ? (
              <button className="button small ghost" type="button" onClick={() => revoke(share.id)} disabled={busy}>
                Revoke
              </button>
            ) : (
              <span className="badge">Revoked</span>
            )}
          </div>
        ))}
        {shares.length === 0 ? <p className="hint">No links yet.</p> : null}
      </div>
    </section>
  );
}
