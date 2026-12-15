"use client";

import { useEffect, useState } from "react";
import { formatDate } from "@/lib/format";

type Comment = {
  id: string;
  body: string;
  createdAt: string;
  authorName: string;
  resolvedAt?: string | null;
};

export function CommentPanel({
  artifactId,
  initialComments,
}: {
  artifactId: string;
  initialComments: Comment[];
}) {
  const [comments, setComments] = useState(initialComments);
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const [resolving, setResolving] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function refresh() {
      const response = await fetch(`/api/artifacts/${artifactId}/comments`);
      if (!response.ok) return;
      const data = await response.json();
      if (!cancelled) setComments(data.comments ?? []);
    }
    const timer = window.setInterval(refresh, 5000);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [artifactId]);

  async function resolve(id: string) {
    setResolving(id);
    try {
      const response = await fetch(`/api/artifacts/${artifactId}/comments/${id}/resolve`, { method: "POST" });
      if (response.ok) {
        setComments((current) =>
          current.map((comment) =>
            comment.id === id ? { ...comment, resolvedAt: new Date().toISOString() } : comment,
          ),
        );
      }
    } finally {
      setResolving(null);
    }
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!body.trim()) return;
    setBusy(true);
    setError(null);
    try {
      const response = await fetch(`/api/artifacts/${artifactId}/comments`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ body }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data?.error?.message ?? "Could not add the comment.");
        return;
      }
      setBody("");
      setComments((current) => [
        ...current,
        {
          id: data.comment.id,
          body: data.comment.body,
          createdAt: data.comment.createdAt,
          authorName: "You",
        },
      ]);
    } catch {
      setError("Network error. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="panel">
      <h2>Comments</h2>
      <div className="side-list">
        {comments.map((comment) => (
          <div className="card" key={comment.id} style={{ padding: 14 }}>
            <div className="meta">
              <strong>{comment.authorName}</strong>
              <span>{formatDate(comment.createdAt)}</span>
              {comment.resolvedAt ? <span className="badge success">Resolved</span> : null}
            </div>
            <p style={{ margin: "8px 0 0", whiteSpace: "pre-wrap" }}>{comment.body}</p>
            {!comment.resolvedAt ? (
              <button
                className="button small ghost"
                type="button"
                onClick={() => resolve(comment.id)}
                disabled={resolving === comment.id}
                style={{ marginTop: 8 }}
              >
                {resolving === comment.id ? "Resolving…" : "Resolve"}
              </button>
            ) : null}
          </div>
        ))}
        {comments.length === 0 ? <p className="hint">No comments yet. Start a thread for your team.</p> : null}
      </div>
      <form className="form" style={{ marginTop: 14 }} onSubmit={submit}>
        <label className="hint" htmlFor="comment-body">Add a comment</label>
        <textarea
          className="textarea"
          id="comment-body"
          value={body}
          onChange={(event) => setBody(event.target.value)}
          placeholder="Leave a note for the team…"
          maxLength={2000}
          rows={3}
        />
        <button className="button small" type="submit" disabled={busy || !body.trim()}>
          {busy ? "Sending…" : "Comment"}
        </button>
        {error ? <div className="error">{error}</div> : null}
      </form>
    </div>
  );
}
