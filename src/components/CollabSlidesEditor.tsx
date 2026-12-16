"use client";

import { useEffect, useRef, useState } from "react";
import * as Y from "yjs";
import { SlideEditor } from "@/components/SlideEditor";

type Slide = { title: string; body: string };

function encode(update: Uint8Array): string {
  let binary = "";
  for (const byte of update) binary += String.fromCharCode(byte);
  return btoa(binary);
}

function decode(value: string): Uint8Array {
  const binary = atob(value);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

export function CollabSlidesEditor({
  artifactId,
  initialValue,
  onChange,
  onAutosaved,
}: {
  artifactId: string;
  initialValue: Slide[];
  onChange: (slides: Slide[]) => void;
  onAutosaved?: (version: number) => void;
}) {
  const [slides, setSlides] = useState<Slide[]>(
    initialValue.length ? initialValue : [{ title: "New slide", body: "" }],
  );
  const [status, setStatus] = useState<"connecting" | "live" | "offline">("connecting");
  const [peers, setPeers] = useState(1);
  const docRef = useRef<Y.Doc | null>(null);
  const onChangeRef = useRef(onChange);
  const onAutosavedRef = useRef(onAutosaved);
  onChangeRef.current = onChange;
  onAutosavedRef.current = onAutosaved;

  useEffect(() => {
    let closed = false;
    const doc = new Y.Doc();
    docRef.current = doc;
    const array = doc.getArray<Y.Map<string>>("slides");
    const configured = process.env.NEXT_PUBLIC_COLLAB_URL;
    const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    const endpoint = configured ?? `${protocol}//${window.location.hostname}:1234`;
    const socket = new WebSocket(`${endpoint}/?artifactId=${encodeURIComponent(artifactId)}`);

    const readSlides = (): Slide[] =>
      array.toArray().map((item) => {
        const map = item as Y.Map<string>;
        return {
          title: typeof map.get("title") === "string" ? map.get("title")! : "",
          body: typeof map.get("body") === "string" ? map.get("body")! : "",
        };
      });

    const publish = () => {
      if (closed) return;
      const next = readSlides();
      setSlides(next);
      onChangeRef.current(next);
    };

    const onUpdate = (update: Uint8Array, origin: unknown) => {
      if (origin !== "remote" && socket.readyState === WebSocket.OPEN) {
        socket.send(JSON.stringify({ type: "update", update: encode(update) }));
      }
    };

    doc.on("update", onUpdate);
    array.observeDeep(publish);

    socket.onopen = () => {
      // Wait for the initial sync frame before enabling edits.
    };
    socket.onmessage = (event) => {
      try {
        const message = JSON.parse(String(event.data));
        if (message.type === "sync") {
          if (!closed) setStatus("live");
          if (typeof message.update === "string") {
            Y.applyUpdate(doc, decode(message.update), "remote");
          }
        } else if (message.type === "update") {
          if (typeof message.update === "string") {
            Y.applyUpdate(doc, decode(message.update), "remote");
          }
        } else if (message.type === "presence" && typeof message.count === "number") {
          setPeers(message.count);
        } else if (message.type === "autosave" && typeof message.version === "number") {
          onAutosavedRef.current?.(message.version);
        }
      } catch {
        // Ignore malformed frames.
      }
    };
    socket.onerror = () => {
      if (!closed) setStatus("offline");
    };
    socket.onclose = () => {
      if (!closed) setStatus("offline");
    };

    return () => {
      closed = true;
      array.unobserveDeep(publish);
      doc.off("update", onUpdate);
      socket.close();
      docRef.current = null;
      doc.destroy();
    };
  }, [artifactId]);

  function updateSlide(index: number, patch: Partial<Slide>) {
    const doc = docRef.current;
    if (status === "live" && doc) {
      const map = doc.getArray<Y.Map<string>>("slides").get(index) as Y.Map<string> | undefined;
      if (!map) return;
      doc.transact(() => {
        for (const [key, value] of Object.entries(patch)) {
          if (typeof value === "string") map.set(key, value);
        }
      }, "local");
      return;
    }
    const next = slides.map((slide, i) => (i === index ? { ...slide, ...patch } : slide));
    setSlides(next);
    onChangeRef.current(next);
  }

  function addSlide() {
    const doc = docRef.current;
    if (status === "live" && doc) {
      const array = doc.getArray<Y.Map<string>>("slides");
      doc.transact(() => {
        const map = new Y.Map<string>();
        map.set("title", "New slide");
        map.set("body", "");
        array.push([map]);
      }, "local");
      return;
    }
    const next = [...slides, { title: "New slide", body: "" }];
    setSlides(next);
    onChangeRef.current(next);
  }

  function removeSlide(index: number) {
    if (slides.length <= 1) return;
    const doc = docRef.current;
    if (status === "live" && doc) {
      const array = doc.getArray<Y.Map<string>>("slides");
      if (index < 0 || index >= array.length) return;
      doc.transact(() => {
        array.delete(index, 1);
      }, "local");
      return;
    }
    const next = slides.filter((_, i) => i !== index);
    setSlides(next);
    onChangeRef.current(next);
  }

  function moveSlide(index: number, delta: number) {
    const nextIndex = index + delta;
    if (nextIndex < 0 || nextIndex >= slides.length) return;
    const doc = docRef.current;
    if (status === "live" && doc) {
      const array = doc.getArray<Y.Map<string>>("slides");
      const item = array.get(index) as Y.Map<string> | undefined;
      if (!item) return;
      doc.transact(() => {
        array.delete(index, 1);
        array.insert(nextIndex, [item]);
      }, "local");
      return;
    }
    const next = [...slides];
    const [item] = next.splice(index, 1);
    next.splice(nextIndex, 0, item);
    setSlides(next);
    onChangeRef.current(next);
  }

  return (
    <div className="field">
      <div className="inline" style={{ justifyContent: "space-between" }}>
        <span>Slides</span>
        <span className={`badge ${status === "live" ? "success" : ""}`}>
          {status === "live"
            ? `Live · ${peers} editor${peers === 1 ? "" : "s"}`
            : status === "connecting"
              ? "Connecting…"
              : "Offline"}
        </span>
      </div>
      <SlideEditor
        slides={slides}
        onUpdate={updateSlide}
        onAdd={addSlide}
        onRemove={removeSlide}
        onMove={moveSlide}
      />
      <span className="hint">
        Live edits are synchronised through the collaboration server and autosaved as versions after
        a short pause. Use Save version to create a checkpoint immediately.
      </span>
    </div>
  );
}
