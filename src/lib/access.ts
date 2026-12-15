import { getMembership } from "@/lib/repository";

export async function canManageArtifact(input: {
  userId: string;
  workspaceId: string;
  ownerId: string;
}): Promise<boolean> {
  if (input.userId === input.ownerId) return true;
  const membership = await getMembership(input.userId, input.workspaceId);
  return membership?.role === "owner" || membership?.role === "admin";
}
