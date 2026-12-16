import Link from "next/link";
import { AppHeader } from "@/components/AppHeader";
import { TeamPanel } from "@/components/TeamPanel";
import { requireSession } from "@/lib/auth";
import { getMembership, listMembers, listWorkspaceInvitations } from "@/lib/repository";

export const dynamic = "force-dynamic";

export default async function TeamPage() {
  const { user, workspace } = await requireSession();
  const membership = await getMembership(user.id, workspace.id);
  const canInvite = membership?.role === "owner" || membership?.role === "admin";
  const [members, invitations] = await Promise.all([
    listMembers(workspace.id),
    listWorkspaceInvitations(workspace.id),
  ]);

  return (
    <>
      <AppHeader user={user} workspace={workspace} />
      <main className="shell page">
        <Link href="/" className="muted">← Library</Link>
        <span className="kicker" style={{ display: "block", marginTop: 26 }}>Workspace</span>
        <h1>{workspace.name}</h1>
        <p className="lede">
          Artifacts are private to their owner until shared with a workspace member as Viewer,
          Commenter, Contributor or Editor. Owners and admins manage invitations and workspace access.
        </p>
        <div style={{ marginTop: 24 }}>
          <TeamPanel
            workspaceId={workspace.id}
            canInvite={Boolean(canInvite)}
            members={members.map((member) => ({
              userId: member.userId,
              email: member.email,
              displayName: member.displayName,
              role: member.role,
            }))}
            initialInvitations={invitations.map((invitation) => ({
              id: invitation.id,
              email: invitation.email,
              role: invitation.role,
              expiresAt: invitation.expiresAt.toISOString(),
              acceptedAt: invitation.acceptedAt?.toISOString() ?? null,
            }))}
          />
        </div>
        <p className="hint" style={{ marginTop: 18 }}>
          Need another workspace? <Link href="/workspaces/new">Create one</Link>.
        </p>
      </main>
    </>
  );
}
