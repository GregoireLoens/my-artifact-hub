import "dotenv/config";
import { createHash } from "node:crypto";
import { WebSocketServer, WebSocket } from "ws";
import * as Y from "yjs";
import { Pool } from "pg";

const port = Number(process.env.COLLAB_PORT ?? 1234);
const connectionString = process.env.DATABASE_URL;
const publicBase = process.env.PUBLIC_BASE_URL ?? "http://localhost:3000";
const autosaveMs = Number(process.env.COLLAB_AUTOSAVE_MS ?? 2500);
const persistMs = Number(process.env.COLLAB_PERSIST_MS ?? 400);
const supportedTypes = new Set(["doc", "markdown", "slides"]);

if (!connectionString) throw new Error("DATABASE_URL is required");

const pool = new Pool({ connectionString });
const wss = new WebSocketServer({ port, maxPayload: 2_000_000 });
const rooms = new Map();
const roomLoads = new Map();

function hash(value) {
  return createHash("sha256").update(value).digest("hex");
}

function contentHash(content) {
  return `sha256:${hash(JSON.stringify(content))}`;
}

function stableStringify(value) {
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(",")}]`;
  if (value && typeof value === "object") {
    const entries = Object.keys(value)
      .sort()
      .map((key) => `${JSON.stringify(key)}:${stableStringify(value[key])}`);
    return `{${entries.join(",")}}`;
  }
  return JSON.stringify(value);
}

function parseCookies(header) {
  const out = {};
  for (const part of (header ?? "").split(";")) {
    const index = part.indexOf("=");
    if (index === -1) continue;
    out[part.slice(0, index).trim()] = decodeURIComponent(part.slice(index + 1).trim());
  }
  return out;
}

function broadcast(room, payload, except = null) {
  const message = JSON.stringify(payload);
  for (const client of room.clients) {
    if (client !== except && client.readyState === WebSocket.OPEN) {
      client.send(message);
    }
  }
}

function broadcastPresence(room) {
  broadcast(room, { type: "presence", count: room.clients.size });
}

async function authorize(req, artifactId) {
  const origin = req.headers.origin;
  if (origin && new URL(origin).origin !== new URL(publicBase).origin) return null;
  const token = parseCookies(req.headers.cookie).ha_session;
  if (!token) return null;
  const session = await pool.query(
    "select user_id, expires_at from sessions where token_hash = $1 limit 1",
    [hash(token)],
  );
  if (!session.rowCount || session.rows[0].expires_at <= new Date()) return null;
  const userId = session.rows[0].user_id;

  const artifact = await pool.query(
    "select id, workspace_id, owner_id, type, title, current_version from artifacts where id = $1 and deleted_at is null limit 1",
    [artifactId],
  );
  if (!artifact.rowCount) return null;
  const row = artifact.rows[0];
  if (!supportedTypes.has(row.type)) return null;

  let allowed = row.owner_id === userId;
  if (!allowed) {
    const membership = await pool.query(
      "select role from memberships where workspace_id = $1 and user_id = $2 limit 1",
      [row.workspace_id, userId],
    );
    if (membership.rowCount && ["owner", "admin"].includes(membership.rows[0].role)) {
      allowed = true;
    }
  }
  if (!allowed) {
    const share = await pool.query(
      "select role from artifact_shares where artifact_id = $1 and user_id = $2 limit 1",
      [row.id, userId],
    );
    if (share.rowCount && share.rows[0].role === "editor") {
      allowed = true;
    }
  }
  if (!allowed) return null;
  return { artifact: row, userId };
}

function seedRoom(room, content) {
  if (room.type === "slides") {
    const slides = Array.isArray(content.slides) ? content.slides : [];
    const array = room.doc.getArray("slides");
    room.doc.transact(() => {
      for (const slide of slides) {
        const map = new Y.Map();
        map.set("title", typeof slide?.title === "string" ? slide.title : "");
        map.set("body", typeof slide?.body === "string" ? slide.body : "");
        array.push([map]);
      }
    });
  } else {
    const markdown = typeof content.markdown === "string" ? content.markdown : "";
    room.doc.getText("markdown").insert(0, markdown);
  }
}

async function loadRoom(artifactRow) {
  const artifactId = artifactRow.id;
  if (rooms.has(artifactId)) return rooms.get(artifactId);
  if (roomLoads.has(artifactId)) return roomLoads.get(artifactId);
  const load = (async () => {
    const version = await pool.query(
      "select content from artifact_versions where artifact_id = $1 and version = $2 limit 1",
      [artifactId, artifactRow.current_version],
    );
    if (!version.rowCount) return null;
    const content = version.rows[0].content ?? {};
    const doc = new Y.Doc();
    const room = {
      doc,
      type: artifactRow.type,
      artifactId,
      workspaceId: artifactRow.workspace_id,
      ownerId: artifactRow.owner_id,
      title: artifactRow.title,
      baseVersion: artifactRow.current_version,
      clients: new Set(),
      lastEditorId: artifactRow.owner_id,
      persistTimer: null,
      autosaveTimer: null,
      autosavePromise: null,
    };

    let restored = false;
    const persisted = await pool.query(
      "select state, base_version from collab_documents where artifact_id = $1 limit 1",
      [artifactId],
    );
    if (persisted.rowCount && Number(persisted.rows[0].base_version) === Number(artifactRow.current_version)) {
      try {
        Y.applyUpdate(doc, Buffer.from(persisted.rows[0].state, "base64"));
        restored = true;
      } catch {
        restored = false;
      }
    }
    if (!restored) seedRoom(room, content);

    rooms.set(artifactId, room);
    return room;
  })();
  roomLoads.set(artifactId, load);
  try {
    return await load;
  } finally {
    roomLoads.delete(artifactId);
  }
}

async function persistRoom(room) {
  if (room.persistTimer) {
    clearTimeout(room.persistTimer);
    room.persistTimer = null;
  }
  const state = Buffer.from(Y.encodeStateAsUpdate(room.doc)).toString("base64");
  try {
    await pool.query(
      `insert into collab_documents (artifact_id, state, base_version, updated_at)
       values ($1, $2, $3, now())
       on conflict (artifact_id) do update set
         state = excluded.state,
         base_version = excluded.base_version,
         updated_at = now()`,
      [room.artifactId, state, room.baseVersion],
    );
  } catch (error) {
    console.error("collab persist failed", error);
  }
}

function schedulePersist(room) {
  if (room.persistTimer) clearTimeout(room.persistTimer);
  room.persistTimer = setTimeout(() => {
    room.persistTimer = null;
    void persistRoom(room);
  }, persistMs);
}

function readDocumentContent(room) {
  if (room.type === "slides") {
    const array = room.doc.getArray("slides");
    const slides = array.toArray().map((item) => {
      const map = item instanceof Y.Map ? item : null;
      return {
        title: typeof map?.get("title") === "string" ? map.get("title") : "",
        body: typeof map?.get("body") === "string" ? map.get("body") : "",
      };
    });
    if (slides.length < 1 || slides.length > 100) return null;
    for (const slide of slides) {
      if (slide.title.length > 200 || slide.body.length > 20_000) return null;
    }
    return { kind: "slides", slides };
  }
  const markdown = room.doc.getText("markdown").toString();
  if (!markdown.length || markdown.length > 2_000_000) return null;
  return { kind: room.type, markdown };
}

async function autosaveRoom(room) {
  if (room.autosaveTimer) {
    clearTimeout(room.autosaveTimer);
    room.autosaveTimer = null;
  }
  if (room.autosavePromise) {
    await room.autosavePromise.catch(() => {});
  }
  const content = readDocumentContent(room);
  if (!content) return;

  room.autosavePromise = (async () => {
    const client = await pool.connect();
    try {
      await client.query("begin");
      const artifactResult = await client.query(
        "select current_version, deleted_at from artifacts where id = $1 for update",
        [room.artifactId],
      );
      const row = artifactResult.rows[0];
      if (!row || row.deleted_at) {
        await client.query("rollback");
        return;
      }
      const currentResult = await client.query(
        "select content from artifact_versions where artifact_id = $1 and version = $2 limit 1",
        [room.artifactId, row.current_version],
      );
      const currentContent = currentResult.rows[0]?.content ?? null;
      if (currentContent && stableStringify(currentContent) === stableStringify(content)) {
        room.baseVersion = Number(row.current_version);
        await client.query("commit");
        await persistRoom(room);
        return;
      }

      const nextVersion = Number(row.current_version) + 1;
      await client.query(
        `insert into artifact_versions (artifact_id, version, title, content, content_hash, created_by, created_via, message)
         values ($1, $2, $3, $4::jsonb, $5, $6, 'collab', $7)`,
        [
          room.artifactId,
          nextVersion,
          room.title,
          JSON.stringify(content),
          contentHash(content),
          room.lastEditorId,
          "Autosaved from live session",
        ],
      );
      await client.query(
        "update artifacts set current_version = $1, updated_at = now() where id = $2",
        [nextVersion, room.artifactId],
      );
      await client.query(
        `insert into audit_events (workspace_id, actor_id, actor_type, action, resource_type, resource_id, metadata)
         values ($1, $2, 'human', 'artifact.autosaved', 'artifact', $3, $4::jsonb)`,
        [room.workspaceId, room.lastEditorId, room.artifactId, JSON.stringify({ version: nextVersion, via: "collab" })],
      );
      await client.query("commit");
      room.baseVersion = nextVersion;
      await persistRoom(room);
      broadcast(room, { type: "autosave", version: nextVersion });
    } catch (error) {
      await client.query("rollback").catch(() => {});
      console.error("collab autosave failed", error);
    } finally {
      client.release();
    }
  })();

  try {
    await room.autosavePromise;
  } finally {
    room.autosavePromise = null;
  }
}

function scheduleAutosave(room) {
  if (room.autosaveTimer) clearTimeout(room.autosaveTimer);
  room.autosaveTimer = setTimeout(() => {
    room.autosaveTimer = null;
    void autosaveRoom(room);
  }, autosaveMs);
}

async function flushRoom(room) {
  if (room.persistTimer) clearTimeout(room.persistTimer);
  if (room.autosaveTimer) clearTimeout(room.autosaveTimer);
  room.persistTimer = null;
  room.autosaveTimer = null;
  await persistRoom(room);
  await autosaveRoom(room);
}

wss.on("connection", async (socket, req) => {
  try {
    const url = new URL(req.url ?? "/", publicBase);
    const artifactId = url.searchParams.get("artifactId") ?? "";
    if (!artifactId) {
      socket.close(1008, "Unauthorized");
      return;
    }
    const auth = await authorize(req, artifactId);
    if (!auth) {
      socket.close(1008, "Unauthorized");
      return;
    }
    const room = await loadRoom(auth.artifact);
    if (!room) {
      socket.close(1011, "Room unavailable");
      return;
    }

    socket.userId = auth.userId;
    room.clients.add(socket);
    socket.send(
      JSON.stringify({
        type: "sync",
        update: Buffer.from(Y.encodeStateAsUpdate(room.doc)).toString("base64"),
        title: room.title,
        artifactType: room.type,
      }),
    );
    broadcastPresence(room);

    socket.on("message", (raw) => {
      try {
        const message = JSON.parse(raw.toString());
        if (message.type !== "update" || typeof message.update !== "string") return;
        Y.applyUpdate(room.doc, Buffer.from(message.update, "base64"), "remote");
        room.lastEditorId = socket.userId;
        broadcast(room, { type: "update", update: message.update }, socket);
        schedulePersist(room);
        scheduleAutosave(room);
      } catch {
        // Ignore malformed frames.
      }
    });

    socket.on("close", () => {
      room.clients.delete(socket);
      broadcastPresence(room);
      if (room.clients.size === 0) {
        void (async () => {
          await flushRoom(room);
          if (room.clients.size === 0) rooms.delete(artifactId);
        })();
      }
    });
  } catch {
    socket.close(1011, "Collaboration error");
  }
});

console.log(`Home Artifact collaboration server listening on ws://localhost:${port}`);
process.on("SIGTERM", async () => {
  wss.close();
  await Promise.allSettled([...rooms.values()].map((room) => flushRoom(room)));
  await pool.end();
  process.exit(0);
});
