"use client";

import { apiFetch } from "@/lib/client";

import { useState } from "react";

type Share = {
  id: string;
  versionMode: string;
  version: number | null;
  createdAt: string;
  revokedAt: string | null;
};

type MemberShare = {
  id: string;
  userId: string;
  email: string;
  displayName: string;
  role: string;
  createdAt: string;
};

export function SharePanel({
  artifactId,
  initialShares,
  initialMembers = [],
}: {
  artifactId: string;
  initialShares: Share[];
  initialMembers?: MemberShare[];
}) {
  const [shares, setShares] = useState(initialShares);
  const [members, setMembers] = useState(initialMembers);
  const [mode, setMode] = useState<"live" | "snapshot">("live");
  const [url, setUrl] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [memberEmail, setMemberEmail] = useState("");
  const [memberRole, setMemberRole] = useState("viewer");
  const [memberBusy, setMemberBusy] = useState(false);
  const [memberError, setMemberError] = useState<string | null>(null);

  async function createShare() {
    setBusy(true);
    setError(null);
    setCopied(false);
    try {
      const response = await apiFetch(`/api/artifacts/${artifactId}/share`, {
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

  async function refreshMembers() {
    const response = await apiFetch(`/api/artifacts/${artifactId}/members`);
    if (!response.ok) return;
    const data = await response.json();
    setMembers(
      (data.members ?? []).map((member: MemberShare) => ({
        ...member,
        createdAt: typeof member.createdAt === "string" ? member.createdAt : new Date(member.createdAt).toISOString(),
      })),
    );
  }

  async function shareWithMember(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMemberBusy(true);
    setMemberError(null);
    try {
      const response = await apiFetch(`/api/artifacts/${artifactId}/members`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email: memberEmail, role: memberRole }),
      });
      const data = await response.json();
      if (!response.ok) {
        setMemberError(data?.error?.message ?? "Could not share with this member.");
        return;
      }
      setMemberEmail("");
      await refreshMembers();
    } catch {
      setMemberError("Network error. Try again.");
    } finally {
      setMemberBusy(false);
    }
  }

  async function removeMember(userId: string) {
    setMemberBusy(true);
    setMemberError(null);
    try {
      const response = await apiFetch(`/api/artifacts/${artifactId}/members/${userId}`, {
        method: "DELETE",
      });
      if (!response.ok) {
        const data = await response.json();
        setMemberError(data?.error?.message ?? "Could not remove this member.");
        return;
      }
      setMembers((current) => current.filter((member) => member.userId !== userId));
    } catch {
      setMemberError("Network error. Try again.");
    } finally {
      setMemberBusy(false);
    }
  }

  async function revoke(shareId: string) {
    setBusy(true);
    setError(null);
    try {
      const response = await apiFetch(`/api/shares/${shareId}`, { method: "DELETE" });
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
        <strong>Share with workspace members</strong>
        <span className="badge">Per-artifact ACL</span>
      </div>
      <p className="hint" style={{ margin: 0 }}>
        Invite an existing member of this workspace by email. Viewer can read, Commenter can comment,
        Contributor can also edit future data, and Editor can save new versions.
      </p>
      <form className="form" onSubmit={shareWithMember}>
        <div className="inline">
          <input
            className="input"
            type="email"
            aria-label="Member email"
            placeholder="teammate@example.com"
            value={memberEmail}
            onChange={(event) => setMemberEmail(event.target.value)}
            required
            style={{ flex: 1 }}
          />
          <select
            className="select"
            aria-label="Artifact role"
            value={memberRole}
            onChange={(event) => setMemberRole(event.target.value)}
            style={{ width: "auto" }}
          >
            <option value="viewer">Viewer</option>
            <option value="commenter">Commenter</option>
            <option value="contributor">Contributor</option>
            <option value="editor">Editor</option>
          </select>
          <button className="button small" type="submit" disabled={memberBusy}>
            {memberBusy ? "Sharing…" : "Share"}
          </button>
        </div>
        {memberError ? <div className="error">{memberError}</div> : null}
      </form>
      <div className="side-list">
        {members.map((member) => (
          <div className="row" key={member.userId}>
            <div>
              <strong>{member.displayName}</strong>
              <div className="hint">{member.email}</div>
            </div>
            <div className="actions">
              <span className="badge">{member.role}</span>
              <button
                className="button small ghost"
                type="button"
                onClick={() => removeMember(member.userId)}
                disabled={memberBusy}
              >
                Remove
              </button>
            </div>
          </div>
        ))}
        {members.length === 0 ? <p className="hint">Not shared with any member yet.</p> : null}
      </div>

      <div className="divider" />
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
