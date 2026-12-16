"use client";

import { apiFetch } from "@/lib/client";

import { useState } from "react";
import { useRouter } from "next/navigation";

const templates = {
  html: (title: string) => ({
    kind: "html",
    html: `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${title}</title></head>
<body style="font-family: system-ui, sans-serif; margin: 0; padding: 3rem; background: #fffdf8; color: #1d2320;">
  <main>
    <p style="color:#b45309;font-weight:700;text-transform:uppercase;letter-spacing:.12em;font-size:.7rem;">Home Artifact</p>
    <h1 style="font-size:2.5rem;">${title}</h1>
    <p>Edit this page, or ask an MCP agent to update it.</p>
  </main>
</body>
</html>`,
  }),
  markdown: (title: string) => ({
    kind: "markdown",
    markdown: `# ${title}\n\nStart writing here.`,
  }),
  doc: (title: string) => ({
    kind: "doc",
    markdown: `# ${title}\n\nStart writing here.`,
  }),
  slides: (title: string) => ({
    kind: "slides",
    slides: [
      { title, body: "A living deck made in Home Artifact." },
      { title: "Next step", body: "Edit this slide or ask your MCP agent to update the deck." },
    ],
  }),
} as const;

export function CreateArtifactForm() {
  const router = useRouter();
  const [type, setType] = useState<keyof typeof templates>("doc");
  const [title, setTitle] = useState("Untitled artifact");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const response = await apiFetch("/api/artifacts", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          type,
          title: title.trim() || "Untitled artifact",
          content: templates[type](title.trim() || "Untitled artifact"),
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data?.error?.message ?? "Could not create the artifact.");
        return;
      }
      router.push(`/artifacts/${data.artifact.id}/edit`);
      router.refresh();
    } catch {
      setError("Network error. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="form" onSubmit={submit}>
      <div className="field">
        <label htmlFor="type">Type</label>
        <select
          className="select"
          id="type"
          value={type}
          onChange={(event) => setType(event.target.value as keyof typeof templates)}
        >
          <option value="doc">Document</option>
          <option value="slides">Slides</option>
          <option value="markdown">Markdown</option>
          <option value="html">HTML</option>
        </select>
      </div>
      <div className="field">
        <label htmlFor="title">Title</label>
        <input
          className="input"
          id="title"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          maxLength={200}
          required
        />
      </div>
      <div className="actions">
        <button className="button" type="submit" disabled={busy}>
          {busy ? "Creating…" : "Create artifact"}
        </button>
        <button className="button secondary" type="button" onClick={() => router.back()}>
          Cancel
        </button>
      </div>
      {error ? <div className="error">{error}</div> : null}
      <p className="hint">
        The artifact is private by default. You can edit it directly or let an MCP agent update it.
      </p>
    </form>
  );
}
