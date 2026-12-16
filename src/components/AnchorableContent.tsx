"use client";

import { useRef } from "react";
import { useCommentAnchor } from "@/components/CommentAnchorContext";

export function AnchorableContent({ children }: { children: React.ReactNode }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const anchorApi = useCommentAnchor();

  function captureSelection() {
    if (!anchorApi?.canComment) return;
    const container = containerRef.current;
    const selection = window.getSelection();
    if (!container || !selection || selection.isCollapsed || selection.rangeCount === 0) return;
    const range = selection.getRangeAt(0);
    if (!container.contains(range.commonAncestorContainer)) return;
    const selected = selection.toString();
    const quote = selected.replace(/\s+/g, " ").trim();
    if (!quote) return;
    const preRange = document.createRange();
    preRange.selectNodeContents(container);
    preRange.setEnd(range.startContainer, range.startOffset);
    const from = preRange.toString().length;
    const to = from + selected.length;
    if (to <= from) return;
    anchorApi.setAnchor({
      kind: "text_range",
      from,
      to,
      quote: quote.slice(0, 500),
    });
  }

  return (
    <div ref={containerRef} onMouseUp={captureSelection} onKeyUp={captureSelection}>
      {children}
    </div>
  );
}
