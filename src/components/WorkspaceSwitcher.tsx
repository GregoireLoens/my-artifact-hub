"use client";

import { apiFetch } from "@/lib/client";

import { useRouter } from "next/navigation";

type WorkspaceOption = { id: string; name: string; role: string };

export function WorkspaceSwitcher({
  workspaces,
  currentId,
}: {
  workspaces: WorkspaceOption[];
  currentId: string;
}) {
  const router = useRouter();

  async function change(workspaceId: string) {
    if (!workspaceId || workspaceId === currentId) return;
    const response = await apiFetch("/api/workspaces/active", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ workspaceId }),
    });
    if (response.ok) {
      router.refresh();
      router.push("/");
    }
  }

  return (
    <select
      className="select"
      value={currentId}
      onChange={(event) => change(event.target.value)}
      aria-label="Active workspace"
      style={{ width: "auto", maxWidth: 190, padding: "7px 9px", fontSize: "0.82rem" }}
    >
      {workspaces.map((workspace) => (
        <option value={workspace.id} key={workspace.id}>
          {workspace.name} · {workspace.role}
        </option>
      ))}
    </select>
  );
}
