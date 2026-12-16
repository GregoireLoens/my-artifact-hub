"use client";

import { apiFetch } from "@/lib/client";

import { useState } from "react";
import { useRouter } from "next/navigation";

type Member = { userId: string; email: string; displayName: string; role: string };
type Invitation = {
  id: string;
  email: string;
  role: string;
  expiresAt: string;
  acceptedAt: string | null;
};

export function TeamPanel({
  workspaceId,
  members,
  initialInvitations,
  canInvite,
}: {
  workspaceId: string;
  members: Member[];
  initialInvitations: Invitation[];
  canInvite: boolean;
}) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<"member" | "admin">("member");
  const [invitations, setInvitations] = useState(initialInvitations);
  const [inviteUrl, setInviteUrl] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function invite(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    setInviteUrl(null);
    try {
      const response = await apiFetch(`/api/workspaces/${workspaceId}/invitations`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email, role }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data?.error?.message ?? "Could not create the invitation.");
        return;
      }
      setInviteUrl(data.invitation.url);
      setInvitations((current) => [
        {
          id: data.invitation.id,
          email,
          role,
          expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
          acceptedAt: null,
        },
        ...current,
      ]);
      setEmail("");
      router.refresh();
    } catch {
      setError("Network error. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="stack">
      <div className="panel">
        <h2>Members</h2>
        <div className="side-list">
          {members.map((member) => (
            <div className="row" key={member.userId}>
              <div>
                <strong>{member.displayName}</strong>
                <div className="hint">{member.email}</div>
              </div>
              <span className="badge">{member.role}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="panel">
        <h2>Invite a teammate</h2>
        {canInvite ? (
          <form className="form" onSubmit={invite}>
            <div className="field">
              <label htmlFor="invite-email">Email</label>
              <input
                className="input"
                id="invite-email"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                required
              />
            </div>
            <div className="field">
              <label htmlFor="invite-role">Role</label>
              <select className="select" id="invite-role" value={role} onChange={(event) => setRole(event.target.value as "member" | "admin")}>
                <option value="member">Member</option>
                <option value="admin">Admin</option>
              </select>
            </div>
            <button className="button" type="submit" disabled={busy}>
              {busy ? "Creating…" : "Create invitation"}
            </button>
          </form>
        ) : (
          <p className="hint">Only workspace owners and admins can invite people.</p>
        )}
        {inviteUrl ? (
          <div className="share-panel" style={{ marginTop: 14 }}>
            <strong>Invitation link</strong>
            <p className="hint" style={{ margin: 0 }}>Send this link to the invited email. It expires in 7 days.</p>
            <input className="input mono" readOnly value={inviteUrl} onFocus={(event) => event.currentTarget.select()} />
          </div>
        ) : null}
        {error ? <div className="error" style={{ marginTop: 12 }}>{error}</div> : null}
        <div className="divider" />
        <h3>Pending invitations</h3>
        <div className="side-list">
          {invitations.filter((invitation) => !invitation.acceptedAt).map((invitation) => (
            <div className="row" key={invitation.id}>
              <div>
                <strong>{invitation.email}</strong>
                <div className="hint">expires {new Date(invitation.expiresAt).toLocaleDateString()}</div>
              </div>
              <span className="badge">{invitation.role}</span>
            </div>
          ))}
          {invitations.filter((invitation) => !invitation.acceptedAt).length === 0 ? (
            <p className="hint">No pending invitations.</p>
          ) : null}
        </div>
      </div>
    </div>
  );
}
