import Link from "next/link";
import { redirect } from "next/navigation";
import { optionalSession } from "@/lib/auth";
import { findWorkspaceInvitation } from "@/lib/repository";
import { csrfTokenFromCookies } from "@/lib/csrf";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ token: string }> };

export default async function InvitePage({ params }: Params) {
  const { token } = await params;
  const session = await optionalSession();
  if (!session) {
    redirect(`/login?next=${encodeURIComponent(`/invite/${token}`)}`);
  }
  const invitation = await findWorkspaceInvitation(token);
  const csrf = await csrfTokenFromCookies();
  if (!invitation) {
    return (
      <main className="shell" style={{ minHeight: "100vh", display: "grid", placeItems: "center" }}>
        <div className="panel" style={{ maxWidth: 520 }}>
          <span className="kicker">Invitation</span>
          <h1 style={{ fontSize: "2rem" }}>This invitation is invalid or expired.</h1>
          <Link className="button" href="/">Back to Home Artifact</Link>
        </div>
      </main>
    );
  }

  return (
    <main className="shell" style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: "40px 0" }}>
      <div className="panel" style={{ width: "min(560px, 100%)" }}>
        <Link href="/" className="brand" style={{ display: "flex", width: "fit-content", marginBottom: 26 }}>
          <span className="brand-mark">HA</span>
          Home Artifact
        </Link>
        <span className="kicker">Workspace invitation</span>
        <h1 style={{ fontSize: "2.2rem" }}>Join {invitation.workspace.name}?</h1>
        <p className="lede">
          You are signed in as <strong>{session.user.email}</strong>. The invitation must match this
          email address. Accepting adds {invitation.workspace.name} to your account.
        </p>
        <form action={`/api/invitations/${token}/accept`} method="post" className="actions">
          <input type="hidden" name="_csrf" value={csrf ?? ""} />
          <button className="button" type="submit">Accept invitation</button>
          <Link className="button secondary" href="/">Cancel</Link>
        </form>
        <p className="hint" style={{ marginTop: 16 }}>
          If you are signed in with the wrong account, sign out and open the invitation again.
        </p>
      </div>
    </main>
  );
}
