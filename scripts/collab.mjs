import "dotenv/config";
import { createHash } from "node:crypto";
import { WebSocketServer, WebSocket } from "ws";
import * as Y from "yjs";
import { Pool } from "pg";

const port = Number(process.env.COLLAB_PORT ?? 1234);
const connectionString = process.env.DATABASE_URL;
const publicBase = process.env.PUBLIC_BASE_URL ?? "http://localhost:3000";

if (!connectionString) throw new Error("DATABASE_URL is required");

const pool = new Pool({ connectionString });
const wss = new WebSocketServer({ port });
const rooms = new Map();
const roomLoads = new Map();

function hash(value) {
  return createHash("sha256").update(value).digest("hex");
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

async function authorize(req) {
  const origin = req.headers.origin;
  if (origin && new URL(origin).origin !== new URL(publicBase).origin) return null;
  const token = parseCookies(req.headers.cookie).ha_session;
  if (!token) return null;
  const session = await pool.query(
    "select user_id, expires_at from sessions where token_hash = $1 limit 1",
    [hash(token)],
  );
  if (!session.rowCount || session.rows[0].expires_at <= new Date()) return null;
  return session.rows[0].user_id;
}

async function loadRoom(artifactId, userId) {
  if (rooms.has(artifactId)) return rooms.get(artifactId);
  if (roomLoads.has(artifactId)) return roomLoads.get(artifactId);
  const load = (async () => {
  const artifact = await pool.query(
    "select id, workspace_id, owner_id, type, title, current_version from artifacts where id = $1 and deleted_at is null limit 1",
    [artifactId],
  );
  if (!artifact.rowCount) return null;
  const row = artifact.rows[0];
  const membership = await pool.query(
    "select role from memberships where workspace_id = $1 and user_id = $2 limit 1",
    [row.workspace_id, userId],
  );
  if (!membership.rowCount) return null;
  const role = membership.rows[0].role;
  if (row.owner_id !== userId && !["owner", "admin"].includes(role)) return null;
  if (!["doc", "markdown"].includes(row.type)) return null;

  const version = await pool.query(
    "select content from artifact_versions where artifact_id = $1 and version = $2 limit 1",
    [artifactId, row.current_version],
  );
  if (!version.rowCount) return null;
  const content = version.rows[0].content ?? {};
  if (typeof content.markdown !== "string") return null;

  const doc = new Y.Doc();
  const text = doc.getText("markdown");
  text.insert(0, content.markdown);
  const room = {
    doc,
    text,
    clients: new Set(),
    artifactId,
    title: row.title,
    type: row.type,
  };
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

wss.on("connection", async (socket, req) => {
  try {
    const url = new URL(req.url ?? "/", publicBase);
    const artifactId = url.searchParams.get("artifactId") ?? "";
    const userId = await authorize(req);
    if (!userId || !artifactId) {
      socket.close(1008, "Unauthorized");
      return;
    }
    const room = await loadRoom(artifactId, userId);
    if (!room) {
      socket.close(1008, "Forbidden or unsupported artifact");
      return;
    }
    room.clients.add(socket);
    socket.send(
      JSON.stringify({
        type: "sync",
        update: Buffer.from(Y.encodeStateAsUpdate(room.doc)).toString("base64"),
        title: room.title,
      }),
    );
    for (const client of room.clients) {
      if (client.readyState === WebSocket.OPEN) {
        client.send(JSON.stringify({ type: "presence", count: room.clients.size }));
      }
    }

    socket.on("message", (raw) => {
      try {
        const message = JSON.parse(raw.toString());
        if (message.type !== "update" || typeof message.update !== "string") return;
        Y.applyUpdate(room.doc, Buffer.from(message.update, "base64"), "remote");
        for (const client of room.clients) {
          if (client !== socket && client.readyState === WebSocket.OPEN) {
            client.send(JSON.stringify({ type: "update", update: message.update }));
          }
        }
      } catch {
        // Ignore malformed frames.
      }
    });

    socket.on("close", () => {
      room.clients.delete(socket);
      if (room.clients.size === 0) rooms.delete(artifactId);
      for (const client of room.clients) {
        if (client.readyState === WebSocket.OPEN) {
          client.send(JSON.stringify({ type: "presence", count: room.clients.size }));
        }
      }
    });
  } catch {
    socket.close(1011, "Collaboration error");
  }
});

console.log(`Home Artifact collaboration server listening on ws://localhost:${port}`);
process.on("SIGTERM", async () => {
  wss.close();
  await pool.end();
  process.exit(0);
});
