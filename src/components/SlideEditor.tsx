"use client";

import { useState } from "react";

const initialSlides = [{ title: "New slide", body: "" }];

export function SlideEditor({
  initial,
  onChange,
}: {
  initial: { title: string; body: string }[];
  onChange: (slides: { title: string; body: string }[]) => void;
}) {
  const [slides, setSlides] = useState(initial.length ? initial : initialSlides);

  function update(next: { title: string; body: string }[]) {
    setSlides(next);
    onChange(next);
  }

  function setSlide(index: number, patch: Partial<{ title: string; body: string }>) {
    update(slides.map((slide, i) => (i === index ? { ...slide, ...patch } : slide)));
  }

  function addSlide() {
    update([...slides, { title: "New slide", body: "" }]);
  }

  function removeSlide(index: number) {
    if (slides.length === 1) return;
    update(slides.filter((_, i) => i !== index));
  }

  function move(index: number, delta: number) {
    const nextIndex = index + delta;
    if (nextIndex < 0 || nextIndex >= slides.length) return;
    const next = [...slides];
    const [item] = next.splice(index, 1);
    next.splice(nextIndex, 0, item);
    update(next);
  }

  return (
    <div className="slide-editor-list">
      {slides.map((slide, index) => (
        <div className="slide-editor-item" key={index}>
          <div className="slide-editor-head">
            <span className="badge">Slide {index + 1}</span>
            <div className="actions">
              <button
                className="button small ghost"
                type="button"
                onClick={() => move(index, -1)}
                disabled={index === 0}
                aria-label="Move slide up"
              >
                ↑
              </button>
              <button
                className="button small ghost"
                type="button"
                onClick={() => move(index, 1)}
                disabled={index === slides.length - 1}
                aria-label="Move slide down"
              >
                ↓
              </button>
              <button
                className="button small ghost"
                type="button"
                onClick={() => removeSlide(index)}
                disabled={slides.length === 1}
              >
                Remove
              </button>
            </div>
          </div>
          <input
            className="input"
            value={slide.title}
            onChange={(event) => setSlide(index, { title: event.target.value })}
            placeholder="Slide title"
          />
          <textarea
            className="textarea"
            value={slide.body}
            onChange={(event) => setSlide(index, { body: event.target.value })}
            placeholder="Slide body"
            rows={4}
          />
        </div>
      ))}
      <button className="button secondary" type="button" onClick={addSlide}>
        Add slide
      </button>
    </div>
  );
}
