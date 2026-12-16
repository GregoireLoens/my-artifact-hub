"use client";

import { apiFetch } from "@/lib/client";

import { useEffect, useState } from "react";
import { formatDate } from "@/lib/format";
import type { CommentAnchor } from "@/domain/comment";
import { useCommentAnchor } from "@/components/CommentAnchorContext";

type Comment = {
  id: string;
  body: string;
  anchor?: CommentAnchor | null;
  createdAt: string;
  authorName: string;
  resolvedAt?: string | null;
};

function describeAnchor(anchor: CommentAnchor | null | undefined): string | null {
  if (!anchor) return null;
  if (anchor.kind === "text_range") {
    return anchor.quote ? `“${anchor.quote}”` : `Text ${anchor.from ?? 0}–${anchor.to ?? 0}`;
  }
  if (anchor.kind === "slide_object") {
    return `Slide ${(anchor.slideIndex ?? 0) + 1}${anchor.quote ? ` · ${anchor.quote}` : ""}`;
  }
  if (anchor.kind === "block") {
    return `Block ${anchor.blockId ?? ""}${anchor.quote ? ` · ${anchor.quote}` : ""}`;
  }
  return "Page";
}

export function CommentPanel({
  artifactId,
  initialComments,
  canComment = true,
}: {
  artifactId: string;
  initialComments: Comment[];
  canComment?: boolean;
}) {
  const [comments, setComments] = useState(initialComments);
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const [resolving, setResolving] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const anchorApi = useCommentAnchor();
  const activeAnchor = anchorApi?.anchor ?? null;

  useEffect(() => {
    let cancelled = false;
    async function refresh() {
      const response = await apiFetch(`/api/artifacts/${artifactId}/comments`);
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
      const response = await apiFetch(`/api/artifacts/${artifactId}/comments/${id}/resolve`, { method: "POST" });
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
      const response = await apiFetch(`/api/artifacts/${artifactId}/comments`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ body, anchor: activeAnchor ?? undefined }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data?.error?.message ?? "Could not add the comment.");
        return;
      }
      setBody("");
      anchorApi?.setAnchor(null);
      setComments((current) => [
        ...current,
        {
          id: data.comment.id,
          body: data.comment.body,
          anchor: data.comment.anchor ?? activeAnchor ?? null,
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
        {comments.map((comment) => {
          const anchorLabel = describeAnchor(comment.anchor);
          return (
            <div className="card" key={comment.id} style={{ padding: 14 }}>
              <div className="meta">
                <strong>{comment.authorName}</strong>
                <span>{formatDate(comment.createdAt)}</span>
                {comment.resolvedAt ? <span className="badge success">Resolved</span> : null}
              </div>
              {anchorLabel ? (
                <div className="hint" style={{ marginTop: 6 }}>
                  Anchored: {anchorLabel}
                </div>
              ) : null}
              <p style={{ margin: "8px 0 0", whiteSpace: "pre-wrap" }}>{comment.body}</p>
              {!comment.resolvedAt && canComment ? (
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
          );
        })}
        {comments.length === 0 ? <p className="hint">No comments yet. Start a thread for your team.</p> : null}
      </div>
      {canComment ? (
        <form className="form" style={{ marginTop: 14 }} onSubmit={submit}>
          {activeAnchor ? (
            <div className="inline" style={{ justifyContent: "space-between" }}>
              <span className="badge accent">Anchored: {describeAnchor(activeAnchor)}</span>
              <button
                className="button small ghost"
                type="button"
                onClick={() => anchorApi?.setAnchor(null)}
              >
                Clear anchor
              </button>
            </div>
          ) : (
            <p className="hint" style={{ margin: 0 }}>
              Select text in a document or use “Comment slide” to anchor this comment.
            </p>
          )}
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
      ) : (
        <p className="hint" style={{ marginTop: 14 }}>
          Your role on this artifact is read-only.
        </p>
      )}
    </div>
  );
}
