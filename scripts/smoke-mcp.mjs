const base = (process.env.HOME_ARTIFACT_URL ?? "http://localhost:3000").replace(/\/$/, "");
const token = process.env.HOME_ARTIFACT_TOKEN;

if (!token) {
  console.error("HOME_ARTIFACT_TOKEN is required");
  process.exit(1);
}

async function rpc(method, params = {}, id = 1) {
  const response = await fetch(`${base}/api/mcp`, {
    method: "POST",
    headers: {
      authorization: `Bearer ${token}`,
      "content-type": "application/json",
      accept: "application/json, text/event-stream",
    },
    body: JSON.stringify({ jsonrpc: "2.0", id, method, params }),
  });
  const body = await response.json();
  if (!response.ok) throw new Error(`HTTP ${response.status}: ${JSON.stringify(body)}`);
  if (body.error) throw new Error(JSON.stringify(body.error));
  return body.result;
}

const init = await rpc("initialize", {
  protocolVersion: "2025-11-25",
  capabilities: {},
  clientInfo: { name: "home-artifact-smoke", version: "0.1.0" },
});
if (!init.serverInfo?.name) throw new Error("Missing serverInfo");

const list = await rpc("tools/list", {}, 2);
const names = new Set(list.tools.map((tool) => tool.name));
for (const required of ["artifact_create", "artifact_get", "artifact_update", "artifact_publish"]) {
  if (!names.has(required)) throw new Error(`Missing tool ${required}`);
}

const created = await rpc(
  "tools/call",
  {
    name: "artifact_create",
    arguments: {
      type: "doc",
      title: `Smoke test ${new Date().toISOString()}`,
      content: { kind: "doc", markdown: "# Smoke\n\nCreated by the MCP smoke test." },
    },
  },
  3,
);
if (created.isError) throw new Error(JSON.stringify(created.structuredContent));
const artifactId = created.structuredContent.artifact.id;

const read = await rpc(
  "tools/call",
  { name: "artifact_get", arguments: { artifactId } },
  4,
);
if (read.structuredContent.artifact.version !== 1) throw new Error("Expected version 1");

const updated = await rpc(
  "tools/call",
  {
    name: "artifact_update",
    arguments: {
      artifactId,
      expectedVersion: 1,
      content: { kind: "doc", markdown: "# Smoke\n\nUpdated by the MCP smoke test." },
      message: "smoke update",
    },
  },
  5,
);
if (updated.structuredContent.artifact.version !== 2) throw new Error("Expected version 2");

const stale = await rpc(
  "tools/call",
  {
    name: "artifact_update",
    arguments: {
      artifactId,
      expectedVersion: 1,
      content: { kind: "doc", markdown: "# Stale" },
    },
  },
  6,
);
if (!stale.isError || stale.structuredContent.error?.code !== "version_conflict") {
  throw new Error("Expected version_conflict");
}

const comment = await rpc(
  "tools/call",
  {
    name: "artifact_comment_create",
    arguments: { artifactId, body: "Smoke test comment" },
  },
  7,
);
if (!comment.structuredContent.comment?.id) throw new Error("Expected comment");

const comments = await rpc(
  "tools/call",
  { name: "artifact_comment_list", arguments: { artifactId } },
  8,
);
if (!Array.isArray(comments.structuredContent.comments)) throw new Error("Expected comments");

const published = await rpc(
  "tools/call",
  { name: "artifact_publish", arguments: { artifactId, versionMode: "live" } },
  9,
);
const publicUrl = published.structuredContent.url;
const publicPage = await fetch(publicUrl);
if (!publicPage.ok) throw new Error(`Public page HTTP ${publicPage.status}`);

console.log(
  JSON.stringify(
    {
      ok: true,
      artifactId,
      version: 2,
      conflict: stale.structuredContent.error.code,
      commentId: comment.structuredContent.comment.id,
      publicUrl,
    },
    null,
    2,
  ),
);
