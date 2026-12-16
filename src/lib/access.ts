import {
  ForbiddenError,
  NotFoundError,
  getArtifact,
  getArtifactShareRole,
  getMembership,
  type ArtifactWithVersion,
} from "@/lib/repository";

export type ArtifactShareRole = "viewer" | "commenter" | "contributor" | "editor";
export type EffectiveArtifactRole = "owner" | ArtifactShareRole | "none";
export type ArtifactPermission = "view" | "comment" | "edit" | "manage";

export const ARTIFACT_SHARE_ROLES: ArtifactShareRole[] = [
  "viewer",
  "commenter",
  "contributor",
  "editor",
];

function isShareRole(value: string | null): value is ArtifactShareRole {
  return value !== null && (ARTIFACT_SHARE_ROLES as string[]).includes(value);
}

async function isWorkspaceManager(userId: string, workspaceId: string): Promise<boolean> {
  const membership = await getMembership(userId, workspaceId);
  return membership?.role === "owner" || membership?.role === "admin";
}

export async function getEffectiveArtifactRole(input: {
  userId: string;
  workspaceId: string;
  ownerId: string;
  artifactId: string;
}): Promise<EffectiveArtifactRole> {
  if (input.userId === input.ownerId) return "owner";
  if (await isWorkspaceManager(input.userId, input.workspaceId)) return "owner";
  const shared = await getArtifactShareRole(input.artifactId, input.userId);
  return isShareRole(shared) ? shared : "none";
}

export function roleAllows(role: EffectiveArtifactRole, permission: ArtifactPermission): boolean {
  if (role === "none") return false;
  if (permission === "view") return true;
  if (role === "owner") return true;
  if (permission === "comment") {
    return role === "editor" || role === "contributor" || role === "commenter";
  }
  if (permission === "edit") return role === "editor";
  return false;
}

/** Workspace owner/admin and artifact owner can govern (share, delete, public links). */
export async function canManageArtifact(input: {
  userId: string;
  workspaceId: string;
  ownerId: string;
}): Promise<boolean> {
  if (input.userId === input.ownerId) return true;
  return isWorkspaceManager(input.userId, input.workspaceId);
}

export async function requireArtifactPermission(input: {
  userId: string;
  workspaceId: string;
  artifactId: string;
  permission: ArtifactPermission;
  artifact?: ArtifactWithVersion | null;
}): Promise<{ artifact: ArtifactWithVersion; role: EffectiveArtifactRole }> {
  const artifact = input.artifact === undefined ? await getArtifact(input.workspaceId, input.artifactId) : input.artifact;
  if (!artifact) throw new NotFoundError("Artifact not found");
  const role = await getEffectiveArtifactRole({
    userId: input.userId,
    workspaceId: input.workspaceId,
    ownerId: artifact.artifact.ownerId,
    artifactId: artifact.artifact.id,
  });
  if (!roleAllows(role, input.permission)) {
    throw new ForbiddenError("You do not have permission to perform this action on this artifact.");
  }
  return { artifact, role };
}
