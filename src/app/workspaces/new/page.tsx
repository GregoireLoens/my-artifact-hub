import Link from "next/link";
import { AppHeader } from "@/components/AppHeader";
import { CreateWorkspaceForm } from "@/components/CreateWorkspaceForm";
import { requireSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function NewWorkspacePage() {
  const { user, workspace } = await requireSession();
  return (
    <>
      <AppHeader user={user} workspace={workspace} />
      <main className="shell page" style={{ maxWidth: 720 }}>
        <Link href="/team" className="muted">← Team</Link>
        <span className="kicker" style={{ display: "block", marginTop: 26 }}>New workspace</span>
        <h1>Give the team its own space.</h1>
        <p className="lede">Create a team workspace, then invite collaborators by email.</p>
        <div className="panel" style={{ marginTop: 24 }}>
          <CreateWorkspaceForm />
        </div>
      </main>
    </>
  );
}
