"use client";

type Slide = { title: string; body: string };

export function SlideEditor({
  slides,
  onUpdate,
  onAdd,
  onRemove,
  onMove,
}: {
  slides: Slide[];
  onUpdate: (index: number, patch: Partial<Slide>) => void;
  onAdd: () => void;
  onRemove: (index: number) => void;
  onMove: (index: number, delta: number) => void;
}) {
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
                onClick={() => onMove(index, -1)}
                disabled={index === 0}
                aria-label="Move slide up"
              >
                ↑
              </button>
              <button
                className="button small ghost"
                type="button"
                onClick={() => onMove(index, 1)}
                disabled={index === slides.length - 1}
                aria-label="Move slide down"
              >
                ↓
              </button>
              <button
                className="button small ghost"
                type="button"
                onClick={() => onRemove(index)}
                disabled={slides.length === 1}
              >
                Remove
              </button>
            </div>
          </div>
          <input
            className="input"
            value={slide.title}
            onChange={(event) => onUpdate(index, { title: event.target.value })}
            placeholder="Slide title"
            maxLength={200}
          />
          <textarea
            className="textarea"
            value={slide.body}
            onChange={(event) => onUpdate(index, { body: event.target.value })}
            placeholder="Slide body"
            maxLength={20_000}
            rows={4}
          />
        </div>
      ))}
      <button className="button secondary" type="button" onClick={onAdd}>
        Add slide
      </button>
    </div>
  );
}
