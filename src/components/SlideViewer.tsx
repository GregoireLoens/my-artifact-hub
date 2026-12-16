"use client";

import { useState } from "react";
import { useCommentAnchor } from "@/components/CommentAnchorContext";

type Slide = { title: string; body: string };

export function SlideViewer({ slides }: { slides: Slide[] }) {
  const [index, setIndex] = useState(0);
  const anchorApi = useCommentAnchor();
  const slide = slides[index] ?? { title: "", body: "" };

  function move(delta: number) {
    setIndex((current) => Math.min(Math.max(current + delta, 0), slides.length - 1));
  }

  return (
    <section className="slide-shell" aria-label="Presentation">
      <div className="slide-stage" aria-live="polite">
        <span className="badge accent">Slide {index + 1} / {slides.length}</span>
        <h2>{slide.title || "Untitled slide"}</h2>
        <p>{slide.body}</p>
      </div>
      <div className="slide-controls">
        <button
          className="button small secondary"
          type="button"
          onClick={() => move(-1)}
          disabled={index === 0}
        >
          Previous
        </button>
        <span>Use the controls to move through the deck.</span>
        {anchorApi?.canComment ? (
          <button
            className="button small secondary"
            type="button"
            onClick={() =>
              anchorApi.setAnchor({
                kind: "slide_object",
                slideIndex: index,
                quote: slide.title ? slide.title.slice(0, 500) : undefined,
              })
            }
          >
            Comment slide
          </button>
        ) : null}
        <button
          className="button small secondary"
          type="button"
          onClick={() => move(1)}
          disabled={index === slides.length - 1}
        >
          Next
        </button>
      </div>
    </section>
  );
}
