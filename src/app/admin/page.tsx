import Link from "next/link";
import { redirect } from "next/navigation";
import { sql } from "drizzle-orm";
import { AppHeader } from "@/components/AppHeader";
import { PasswordResetPanel } from "@/components/PasswordResetPanel";
import { requireSession } from "@/lib/auth";
import { getDb } from "@/db";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const { user, workspace } = await requireSession();
  if (!user.isInstanceAdmin) redirect("/");

  const db = getDb();
  const [users, workspaces, artifacts] = await Promise.all([
    db.execute(sql`select count(*)::int as count from users`),
    db.execute(sql`select count(*)::int as count from workspaces`),
    db.execute(sql`select count(*)::int as count from artifacts where deleted_at is null`),
  ]);

  return (
    <>
      <AppHeader user={user} workspace={workspace} />
      <main className="shell page">
        <Link href="/" className="muted">← Library</Link>
        <span className="kicker" style={{ display: "block", marginTop: 26 }}>Instance</span>
        <h1>Administration.</h1>
        <p className="lede">
          Instance overview and one-time password reset links. Member management, audit export,
          retention and policy controls are the next V1 hardening items.
        </p>
        <div className="grid" style={{ marginTop: 24 }}>
          <div className="panel"><span className="badge">Users</span><h2>{Number(users.rows[0]?.count ?? 0)}</h2></div>
          <div className="panel"><span className="badge">Workspaces</span><h2>{Number(workspaces.rows[0]?.count ?? 0)}</h2></div>
          <div className="panel"><span className="badge">Artifacts</span><h2>{Number(artifacts.rows[0]?.count ?? 0)}</h2></div>
        </div>
        <div style={{ marginTop: 18 }}>
          <PasswordResetPanel />
        </div>
        <div className="panel" style={{ marginTop: 18 }}>
          <h2>System</h2>
          <p className="hint">Health endpoint: <code>/api/health</code>. Database is the source of truth. Object storage is not enabled in this alpha.</p>
        </div>
      </main>
    </>
  );
}
