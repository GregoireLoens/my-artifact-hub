"use client";

import { apiFetch } from "@/lib/client";

import { useState } from "react";
import { formatDate } from "@/lib/format";

type Version = {
  id: string;
  version: number;
  title: string;
  contentHash: string;
  createdVia: string;
  createdAt: string;
};

export function VersionHistory({
  artifactId,
  initialVersions,
  currentVersion,
  canEdit = true,
}: {
  artifactId: string;
  initialVersions: Version[];
  currentVersion: number;
  canEdit?: boolean;
}) {
  const [versions] = useState(initialVersions);
  const [busy, setBusy] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function restore(version: number) {
    setBusy(version);
    setError(null);
    try {
      const response = await apiFetch(`/api/artifacts/${artifactId}/versions/${version}/restore`, {
        method: "POST",
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data?.error?.message ?? "Could not restore the version.");
        return;
      }
      window.location.reload();
    } catch {
      setError("Network error. Try again.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="panel">
      <h2>Version history</h2>
      {error ? <div className="error">{error}</div> : null}
      <div className="side-list">
        {versions.map((version) => (
          <div className="row" key={version.id}>
            <div>
              <strong>v{version.version}</strong>
              <div className="hint">
                {version.createdVia} · {formatDate(version.createdAt)}
              </div>
            </div>
            <div className="actions">
              <span className="mono muted">{version.contentHash.slice(0, 15)}…</span>
              {version.version !== currentVersion && canEdit ? (
                <button
                  className="button small ghost"
                  type="button"
                  onClick={() => restore(version.version)}
                  disabled={busy !== null}
                >
                  {busy === version.version ? "Restoring…" : "Restore"}
                </button>
              ) : (
                <span className="badge success">Current</span>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
