import Link from "next/link";
import type { User, Workspace } from "@/db/schema";
import { LogoutButton } from "@/components/LogoutButton";
import { WorkspaceSwitcher } from "@/components/WorkspaceSwitcher";
import { listWorkspaces } from "@/lib/repository";

export async function AppHeader({ user, workspace }: { user: User; workspace: Workspace }) {
  const workspaces = await listWorkspaces(user.id);
  return (
    <header className="topbar">
      <div className="shell topbar-inner">
        <Link href="/" className="brand">
          <span className="brand-mark" aria-hidden="true">
            HA
          </span>
          Home Artifact
        </Link>
        <nav className="topnav" aria-label="Main navigation">
          <WorkspaceSwitcher workspaces={workspaces} currentId={workspace.id} />
          <Link href="/">Library</Link>
          <Link href="/artifacts/new">New</Link>
          <Link href="/team">Team</Link>
          {user.isInstanceAdmin ? <Link href="/admin">Admin</Link> : null}
          <Link href="/settings">Agents</Link>
          <span className="muted" title={workspace.name}>
            {user.email}
          </span>
          <LogoutButton />
        </nav>
      </div>
    </header>
  );
}
