import Link from "next/link";
import { AppHeader } from "@/components/AppHeader";
import { requireSession } from "@/lib/auth";
import { listArtifactsForUser } from "@/lib/repository";
import { formatDate } from "@/lib/format";
import { safeArtifactType, artifactTypeLabel } from "@/domain/artifact";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const { user, workspace } = await requireSession();
  const artifacts = await listArtifactsForUser(workspace.id, user.id);

  return (
    <>
      <AppHeader user={user} workspace={workspace} />
      <main className="shell page">
        <section className="hero">
          <div>
            <span className="kicker">Your workspace</span>
            <h1>Work that outlives the chat.</h1>
            <p className="lede">
              Create an artifact in Home Artifact, or let any MCP agent create one for you.
              Durable, versioned, shareable, and isolated by default.
            </p>
            <div className="actions" style={{ marginTop: 22 }}>
              <Link className="button" href="/artifacts/new">New artifact</Link>
              <Link className="button secondary" href="/settings">Connect an agent</Link>
            </div>
          </div>
          <aside className="hero-card">
            <span className="badge accent">MCP only</span>
            <h2 style={{ marginTop: 14 }}>No chat console.</h2>
            <p>
              Agent access is a personal access token plus the MCP endpoint. Your agent keeps its own
              interface; Home Artifact keeps the artifact.
            </p>
            <code>POST /api/mcp</code>
            <code>Authorization: Bearer ha_pat_…</code>
          </aside>
        </section>

        <div className="toolbar">
          <div>
            <h2>Library</h2>
            <p>{artifacts.length} artifact{artifacts.length === 1 ? "" : "s"} in {workspace.name}</p>
          </div>
          <Link className="button small secondary" href="/artifacts/new">+ New</Link>
        </div>

        {artifacts.length === 0 ? (
          <div className="empty">
            <strong>No artifacts yet.</strong>
            <p>Create a document, a deck, or a sandboxed HTML page. Or connect an agent and ask it to publish one.</p>
            <Link className="button" href="/artifacts/new">Create the first artifact</Link>
          </div>
        ) : (
          <div className="grid">
            {artifacts.map((artifact) => {
              const type = safeArtifactType(artifact.type);
              return (
                <Link className="card artifact-card" href={`/artifacts/${artifact.id}`} key={artifact.id}>
                  <div>
                    <div className="inline" style={{ justifyContent: "space-between" }}>
                      <span className="badge">{type ? artifactTypeLabel(type) : artifact.type}</span>
                      {artifact.visibility === "link" ? <span className="badge accent">Link</span> : <span className="badge">Private</span>}
                    </div>
                    <h3>{artifact.title}</h3>
                    <p>{artifact.description || "No description."}</p>
                  </div>
                  <div className="meta">
                    <span>v{artifact.currentVersion}</span>
                    <span>{formatDate(artifact.updatedAt)}</span>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </main>
      <footer className="shell footer">
        Home Artifact · Apache-2.0 · self-hosted
      </footer>
    </>
  );
}
