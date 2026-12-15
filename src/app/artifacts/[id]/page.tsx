import Link from "next/link";
import { notFound } from "next/navigation";
import { AppHeader } from "@/components/AppHeader";
import { MarkdownView } from "@/components/MarkdownView";
import { SharePanel } from "@/components/SharePanel";
import { CommentPanel } from "@/components/CommentPanel";
import { VersionHistory } from "@/components/VersionHistory";
import { SlideViewer } from "@/components/SlideViewer";
import { DeleteArtifactButton } from "@/components/DeleteArtifactButton";
import { requireSession } from "@/lib/auth";
import { canManageArtifact } from "@/lib/access";
import { artifactTypeLabel, safeArtifactType } from "@/domain/artifact";
import { getArtifact, listComments, listShareLinks, listVersions } from "@/lib/repository";
import { formatDate } from "@/lib/format";
import { parseContent, secureArtifactHtml, slidesFromContent } from "@/lib/content";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ id: string }> };

export default async function ArtifactPage({ params }: Params) {
  const { user, workspace } = await requireSession();
  const { id } = await params;
  const result = await getArtifact(workspace.id, id);
  if (!result) notFound();

  const type = safeArtifactType(result.artifact.type);
  if (!type) notFound();
  const content = parseContent(type, result.version.content);
  const canManage = await canManageArtifact({
    userId: user.id,
    workspaceId: workspace.id,
    ownerId: result.artifact.ownerId,
  });
  const [versions, shares, comments] = await Promise.all([
    listVersions(workspace.id, id),
    listShareLinks(workspace.id, id),
    listComments(workspace.id, id),
  ]);

  return (
    <>
      <AppHeader user={user} workspace={workspace} />
      <main className="shell page">
        <Link href="/" className="muted">← Library</Link>
        <header className="artifact-header">
          <div>
            <div className="inline">
              <span className="badge accent">{artifactTypeLabel(type)}</span>
              <span className="badge">v{result.artifact.currentVersion}</span>
              {result.artifact.visibility === "link" ? <span className="badge success">Link active</span> : null}
            </div>
            <h1 className="artifact-title">{result.artifact.title}</h1>
            <div className="artifact-subtitle">
              Updated {formatDate(result.artifact.updatedAt)} · {result.version.contentHash.slice(0, 19)}…
            </div>
          </div>
          <div className="actions">
            {canManage ? (
              <>
                <Link className="button secondary" href={`/artifacts/${id}/edit`}>Edit</Link>
                <DeleteArtifactButton artifactId={id} />
              </>
            ) : (
              <span className="badge">Read only</span>
            )}
          </div>
        </header>

        <div className="split">
          <div className="stack">
            {type === "html" && content.kind === "html" ? (
              <iframe
                className="artifact-frame"
                title={result.artifact.title}
                sandbox="allow-scripts"
                referrerPolicy="no-referrer"
                srcDoc={secureArtifactHtml(content.html)}
              />
            ) : type === "slides" ? (
              <SlideViewer slides={slidesFromContent(content)} />
            ) : content.kind === "markdown" || content.kind === "doc" ? (
              <MarkdownView source={content.markdown} />
            ) : null}

            <VersionHistory
              artifactId={id}
              currentVersion={result.artifact.currentVersion}
              initialVersions={versions.map((version) => ({
                id: version.id,
                version: version.version,
                title: version.title,
                contentHash: version.contentHash,
                createdVia: version.createdVia,
                createdAt: version.createdAt.toISOString(),
              }))}
            />
          </div>

          <aside className="stack">
            {canManage ? (
              <SharePanel
                artifactId={id}
                initialShares={shares.map((share) => ({
                  ...share,
                  createdAt: share.createdAt.toISOString(),
                  revokedAt: share.revokedAt?.toISOString() ?? null,
                }))}
              />
            ) : null}
            <CommentPanel
              artifactId={id}
              initialComments={comments.map((comment) => ({
                id: comment.id,
                body: comment.body,
                createdAt: comment.createdAt.toISOString(),
                authorName: comment.authorName,
                resolvedAt: comment.resolvedAt?.toISOString() ?? null,
              }))}
            />
            <div className="panel">
              <h2>Artifact details</h2>
              <div className="meta">
                <span>Type: {artifactTypeLabel(type)}</span>
                <span>Owner: {user.displayName}</span>
                <span>Version: {result.artifact.currentVersion}</span>
                <span>Visibility: {result.artifact.visibility}</span>
              </div>
              <div className="divider" />
              <p className="hint" style={{ margin: 0 }}>
                HTML content runs in a sandbox without cookies or parent DOM access. MCP agents can
                read and update this artifact with a personal access token.
              </p>
            </div>
          </aside>
        </div>
      </main>
    </>
  );
}
