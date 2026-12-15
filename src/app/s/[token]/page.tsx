import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MarkdownView } from "@/components/MarkdownView";
import { SlideViewer } from "@/components/SlideViewer";
import { safeArtifactType, artifactTypeLabel } from "@/domain/artifact";
import { getPublicArtifact } from "@/lib/repository";
import { parseContent, secureArtifactHtml, slidesFromContent } from "@/lib/content";
import { formatDate } from "@/lib/format";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ token: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { token } = await params;
  const result = await getPublicArtifact(token);
  return {
    title: result ? `${result.artifact.title} · Home Artifact` : "Artifact not found",
    robots: { index: false, follow: false, nocache: true },
  };
}

export default async function PublicArtifactPage({ params }: Params) {
  const { token } = await params;
  const result = await getPublicArtifact(token);
  if (!result) notFound();

  const type = safeArtifactType(result.artifact.type);
  if (!type) notFound();
  const content = parseContent(type, result.version.content);

  return (
    <>
      <header className="topbar">
        <div className="shell topbar-inner">
          <Link href="/" className="brand">
            <span className="brand-mark" aria-hidden="true">HA</span>
            Home Artifact
          </Link>
          <span className="badge">Public unlisted</span>
        </div>
      </header>
      <main className="shell page">
        <header className="artifact-header">
          <div>
            <span className="badge accent">{artifactTypeLabel(type)}</span>
            <h1 className="artifact-title">{result.artifact.title}</h1>
            <div className="artifact-subtitle">
              Shared {formatDate(result.artifact.updatedAt)} · version {result.version.version}
            </div>
          </div>
        </header>
        <p className="public-warning">
          This content is user-generated and unverified. This page is not indexed and does not expose
          a public directory. Do not enter sensitive information unless you trust the author.
        </p>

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
      </main>
      <footer className="shell footer">
        Made with Home Artifact · read-only public link · no account required
      </footer>
    </>
  );
}
