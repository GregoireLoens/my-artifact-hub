"use client";

import { apiFetch } from "@/lib/client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function DeleteArtifactButton({ artifactId }: { artifactId: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function remove() {
    if (!window.confirm("Move this artifact to the trash? This cannot be undone from the current UI.")) {
      return;
    }
    setBusy(true);
    const response = await apiFetch(`/api/artifacts/${artifactId}`, { method: "DELETE" });
    if (response.ok) {
      router.push("/");
      router.refresh();
    } else {
      setBusy(false);
      window.alert("Could not delete the artifact.");
    }
  }

  return (
    <button className="button small danger" type="button" onClick={remove} disabled={busy}>
      {busy ? "Deleting…" : "Delete"}
    </button>
  );
}
