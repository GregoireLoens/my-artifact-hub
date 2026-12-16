"use client";

import { apiFetch } from "@/lib/client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { MarkdownView } from "@/components/MarkdownView";
import { CollabSlidesEditor } from "@/components/CollabSlidesEditor";
import { CollabMarkdownEditor } from "@/components/CollabMarkdownEditor";

type Slide = { title: string; body: string };

export function ArtifactEditor({
  artifactId,
  initialTitle,
  type,
  initialVersion,
  initialContent,
}: {
  artifactId: string;
  initialTitle: string;
  type: "html" | "markdown" | "doc" | "slides";
  initialVersion: number;
  initialContent: Record<string, unknown>;
}) {
  const router = useRouter();
  const [title, setTitle] = useState(initialTitle);
  const [version, setVersion] = useState(initialVersion);
  const [markdown, setMarkdown] = useState(
    typeof initialContent.markdown === "string" ? initialContent.markdown : "",
  );
  const [html, setHtml] = useState(typeof initialContent.html === "string" ? initialContent.html : "");
  const [slides, setSlides] = useState<Slide[]>(
    Array.isArray(initialContent.slides)
      ? (initialContent.slides as Slide[])
      : [{ title: "New slide", body: "" }],
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [conflict, setConflict] = useState<number | null>(null);
  const [saved, setSaved] = useState(false);
  const [autosaved, setAutosaved] = useState<number | null>(null);

  function content() {
    if (type === "html") return { kind: "html", html };
    if (type === "slides") return { kind: "slides", slides };
    return { kind: type, markdown };
  }

  function handleAutosaved(nextVersion: number) {
    setVersion(nextVersion);
    setAutosaved(nextVersion);
  }

  async function save() {
    setBusy(true);
    setError(null);
    setConflict(null);
    setSaved(false);
    setAutosaved(null);
    try {
      const response = await apiFetch(`/api/artifacts/${artifactId}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          expectedVersion: version,
          title,
          content: content(),
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        if (response.status === 409) {
          setConflict(Number(data?.error?.currentVersion ?? 0));
          setError("This artifact changed while you were editing. Reload before saving again.");
        } else {
          setError(data?.error?.message ?? "Could not save.");
        }
        return;
      }
      setVersion(Number(data.artifact.version));
      setSaved(true);
      router.refresh();
    } catch {
      setError("Network error. Try again.");
    } finally {
      setBusy(false);
    }
  }

  function reload() {
    window.location.reload();
  }

  return (
    <div className="stack">
      <div className="toolbar">
        <div>
          <div className="kicker">Editing v{version}</div>
          <h1 className="artifact-title" style={{ marginBottom: 0 }}>{title}</h1>
        </div>
        <div className="actions">
          <Link className="button secondary" href={`/artifacts/${artifactId}`}>
            View
          </Link>
          <button className="button" type="button" onClick={save} disabled={busy}>
            {busy ? "Saving…" : "Save version"}
          </button>
        </div>
      </div>

      {error ? (
        <div className="error">
          {error}
          {conflict ? (
            <span> Current version: {conflict}.</span>
          ) : null}
          {conflict ? (
            <button className="button small secondary" type="button" onClick={reload} style={{ marginLeft: 12 }}>
              Reload
            </button>
          ) : null}
        </div>
      ) : null}
      {saved ? <div className="success">Saved as version {version}.</div> : null}
      {!saved && autosaved ? (
        <div className="success">Autosaved as version {autosaved}.</div>
      ) : null}

      <div className="field">
        <label htmlFor="artifact-title">Title</label>
        <input
          className="input"
          id="artifact-title"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          maxLength={200}
        />
      </div>

      {type === "html" ? (
        <div className="editor-layout">
          <div className="editor-pane field">
            <label htmlFor="html-source">HTML source</label>
            <textarea
              className="textarea"
              id="html-source"
              value={html}
              onChange={(event) => setHtml(event.target.value)}
              spellCheck={false}
            />
          </div>
          <div className="preview-pane">
            <iframe
              className="artifact-frame"
              style={{ minHeight: "65vh" }}
              title="HTML artifact preview"
              sandbox="allow-scripts"
              srcDoc={html}
            />
          </div>
        </div>
      ) : type === "slides" ? (
        <div className="editor-layout">
          <div className="editor-pane">
            <CollabSlidesEditor
              artifactId={artifactId}
              initialValue={slides}
              onChange={setSlides}
              onAutosaved={handleAutosaved}
            />
          </div>
          <div className="preview-pane" style={{ padding: 20 }}>
            <p className="kicker">Preview</p>
            {slides.map((slide, index) => (
              <div className="card" key={index} style={{ marginBottom: 10 }}>
                <span className="badge">Slide {index + 1}</span>
                <h3>{slide.title || "Untitled slide"}</h3>
                <p className="muted" style={{ whiteSpace: "pre-wrap" }}>{slide.body}</p>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="editor-layout">
          <div className="editor-pane">
            <CollabMarkdownEditor
              artifactId={artifactId}
              initialValue={markdown}
              onChange={setMarkdown}
              onAutosaved={handleAutosaved}
            />
          </div>
          <div className="preview-pane">
            <MarkdownView source={markdown} />
          </div>
        </div>
      )}

      <div className="actions">
        <button className="button" type="button" onClick={save} disabled={busy}>
          {busy ? "Saving…" : "Save version"}
        </button>
        <Link className="button secondary" href={`/artifacts/${artifactId}`}>
          Back to artifact
        </Link>
      </div>
    </div>
  );
}
