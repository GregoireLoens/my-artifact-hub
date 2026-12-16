import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { AppHeader } from "@/components/AppHeader";
import { ArtifactEditor } from "@/components/ArtifactEditor";
import { requireSession } from "@/lib/auth";
import { getEffectiveArtifactRole, roleAllows } from "@/lib/access";
import { getArtifact } from "@/lib/repository";
import { safeArtifactType } from "@/domain/artifact";
import { parseContent } from "@/lib/content";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ id: string }> };

export default async function EditArtifactPage({ params }: Params) {
  const { user, workspace } = await requireSession();
  const { id } = await params;
  const result = await getArtifact(workspace.id, id);
  if (!result) notFound();
  const type = safeArtifactType(result.artifact.type);
  if (!type) notFound();
  const content = parseContent(type, result.version.content);
  const role = await getEffectiveArtifactRole({
    userId: user.id,
    workspaceId: workspace.id,
    ownerId: result.artifact.ownerId,
    artifactId: id,
  });
  if (role === "none") notFound();
  if (!roleAllows(role, "edit")) redirect(`/artifacts/${id}`);

  return (
    <>
      <AppHeader user={user} workspace={workspace} />
      <main className="shell page">
        <Link href={`/artifacts/${id}`} className="muted">← Artifact</Link>
        <ArtifactEditor
          artifactId={id}
          initialTitle={result.artifact.title}
          type={type}
          initialVersion={result.artifact.currentVersion}
          initialContent={content as Record<string, unknown>}
        />
      </main>
    </>
  );
}
