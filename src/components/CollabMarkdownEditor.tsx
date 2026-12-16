"use client";

import { useEffect, useRef, useState } from "react";
import * as Y from "yjs";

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

export function CollabMarkdownEditor({
  artifactId,
  initialValue,
  onChange,
  onAutosaved,
}: {
  artifactId: string;
  initialValue: string;
  onChange: (value: string) => void;
  onAutosaved?: (version: number) => void;
}) {
  const [value, setValue] = useState(initialValue);
  const [status, setStatus] = useState<"connecting" | "live" | "offline">("connecting");
  const [peers, setPeers] = useState(1);
  const onChangeRef = useRef(onChange);
  const onAutosavedRef = useRef(onAutosaved);
  const textRef = useRef<Y.Text | null>(null);
  onChangeRef.current = onChange;
  onAutosavedRef.current = onAutosaved;

  useEffect(() => {
    let closed = false;
    const doc = new Y.Doc();
    const text = doc.getText("markdown");
    textRef.current = text;
    const configured = process.env.NEXT_PUBLIC_COLLAB_URL;
    const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    const endpoint =
      configured ?? `${protocol}//${window.location.hostname}:1234`;
    const socket = new WebSocket(`${endpoint}/?artifactId=${encodeURIComponent(artifactId)}`);

    const publish = () => {
      const next = text.toString();
      if (!closed) {
        setValue(next);
        onChangeRef.current(next);
      }
    };

    const onUpdate = (update: Uint8Array, origin: unknown) => {
      if (origin !== "remote" && socket.readyState === WebSocket.OPEN) {
        socket.send(JSON.stringify({ type: "update", update: encode(update) }));
      }
    };

    doc.on("update", onUpdate);
    text.observe(publish);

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
        }
        if (message.type === "presence" && typeof message.count === "number") {
          setPeers(message.count);
        }
        if (message.type === "autosave" && typeof message.version === "number") {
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
      text.unobserve(publish);
      doc.off("update", onUpdate);
      socket.close();
      textRef.current = null;
      doc.destroy();
    };
  }, [artifactId]);

  function edit(next: string) {
    const text = textRef.current;
    if (status === "live" && text) {
      text.doc?.transact(() => {
        text.delete(0, text.length);
        text.insert(0, next);
      }, "local");
      return;
    }
    setValue(next);
    onChangeRef.current(next);
  }

  return (
    <div className="field">
      <div className="inline" style={{ justifyContent: "space-between" }}>
        <label htmlFor="collab-markdown">Markdown</label>
        <span className={`badge ${status === "live" ? "success" : ""}`}>
          {status === "live" ? `Live · ${peers} editor${peers === 1 ? "" : "s"}` : status === "connecting" ? "Connecting…" : "Offline"}
        </span>
      </div>
      <textarea
        className="textarea"
        id="collab-markdown"
        value={value}
        onChange={(event) => edit(event.target.value)}
        readOnly={status === "connecting"}
        spellCheck
      />
      <span className="hint">
        Live edits are synchronised through the collaboration server and autosaved as versions after
        a short pause. Use Save version to create a checkpoint immediately.
      </span>
    </div>
  );
}
