import { and, desc, eq, inArray, isNull, ne, or, sql } from "drizzle-orm";
import { getDb } from "@/db";
import {
  artifactShares,
  artifactVersions,
  artifacts,
  auditEvents,
  comments,
  memberships,
  passwordResets,
  pats,
  sessions,
  shareLinks,
  users,
  workspaceInvitations,
  workspaces,
  type Artifact,
  type ArtifactVersion,
  type User,
  type Workspace,
} from "@/db/schema";
import {
  assertExpectedVersion,
  contentSchemas,
  type ArtifactContent,
  type ArtifactType,
  validateContent,
} from "@/domain/artifact";
import { contentHash, randomToken, sha256, tokenHint } from "@/lib/crypto";

export class NotFoundError extends Error {
  constructor(message = "Not found") {
    super(message);
    this.name = "NotFoundError";
  }
}

export class UnauthorizedError extends Error {
  constructor(message = "Unauthorized") {
    super(message);
    this.name = "UnauthorizedError";
  }
}

export class ForbiddenError extends Error {
  constructor(message = "Forbidden") {
    super(message);
    this.name = "ForbiddenError";
  }
}

export interface ArtifactWithVersion {
  artifact: Artifact;
  version: ArtifactVersion;
}

export interface PublicArtifact extends ArtifactWithVersion {
  shareId: string;
}

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export async function createUser(input: {
  email: string;
  passwordHash: string;
  displayName: string;
}): Promise<{ user: User; workspace: Workspace }> {
  const db = getDb();
  return db.transaction(async (tx) => {
    const existing = await tx
      .select({ id: users.id })
      .from(users)
      .where(eq(users.email, normalizeEmail(input.email)))
      .limit(1);
    if (existing.length > 0) {
      throw new Error("EMAIL_TAKEN");
    }

    const count = await tx.select({ count: sql<number>`count(*)::int` }).from(users);
    const isFirst = (count[0]?.count ?? 0) === 0;
    const [user] = await tx
      .insert(users)
      .values({
        email: normalizeEmail(input.email),
        passwordHash: input.passwordHash,
        displayName: input.displayName.trim(),
        isInstanceAdmin: isFirst,
      })
      .returning();

    const baseName = input.displayName.trim() || "Personal";
    const [workspace] = await tx
      .insert(workspaces)
      .values({
        name: `${baseName}'s workspace`,
        slug: `personal-${user.id.slice(0, 8)}`,
        kind: "personal",
        ownerId: user.id,
      })
      .returning();

    await tx.insert(memberships).values({
      workspaceId: workspace.id,
      userId: user.id,
      role: "owner",
    });

    await tx.insert(auditEvents).values({
      workspaceId: workspace.id,
      actorId: user.id,
      actorType: "user",
      action: "user.registered",
      resourceType: "user",
      resourceId: user.id,
    });

    return { user, workspace };
  });
}

export async function findUserByEmail(email: string): Promise<User | null> {
  const db = getDb();
  const rows = await db
    .select()
    .from(users)
    .where(eq(users.email, normalizeEmail(email)))
    .limit(1);
  return rows[0] ?? null;
}

export async function getWorkspaceForUser(userId: string): Promise<Workspace | null> {
  const db = getDb();
  const rows = await db
    .select({ workspace: workspaces })
    .from(memberships)
    .innerJoin(workspaces, eq(memberships.workspaceId, workspaces.id))
    .where(eq(memberships.userId, userId))
    .limit(1);
  return rows[0]?.workspace ?? null;
}

export async function createSession(userId: string): Promise<{ token: string; expiresAt: Date }> {
  const db = getDb();
  const token = randomToken();
  const expiresAt = new Date(Date.now() + 1000 * 60 * 60 * 24 * 30);
  await db.insert(sessions).values({
    userId,
    tokenHash: sha256(token),
    expiresAt,
  });
  return { token, expiresAt };
}

export async function getSessionUser(
  token: string,
  workspaceId?: string,
): Promise<{
  user: User;
  workspace: Workspace;
  role: string;
} | null> {
  const db = getDb();
  const now = new Date();
  const rows = await db
    .select({
      user: users,
      session: sessions,
      workspace: workspaces,
      role: memberships.role,
    })
    .from(sessions)
    .innerJoin(users, eq(sessions.userId, users.id))
    .innerJoin(memberships, eq(memberships.userId, users.id))
    .innerJoin(workspaces, eq(memberships.workspaceId, workspaces.id))
    .where(eq(sessions.tokenHash, sha256(token)))
    .orderBy(memberships.createdAt)
    .limit(20);
  const first = rows[0];
  if (!first || first.session.expiresAt <= now) {
    return null;
  }
  const row = rows.find((candidate) => candidate.workspace.id === workspaceId) ?? first;

  await db
    .update(sessions)
    .set({ lastUsedAt: now })
    .where(eq(sessions.id, first.session.id));

  return { user: row.user, workspace: row.workspace, role: row.role };
}

export async function listWorkspaces(userId: string) {
  const db = getDb();
  return db
    .select({
      id: workspaces.id,
      name: workspaces.name,
      kind: workspaces.kind,
      role: memberships.role,
    })
    .from(memberships)
    .innerJoin(workspaces, eq(memberships.workspaceId, workspaces.id))
    .where(eq(memberships.userId, userId))
    .orderBy(memberships.createdAt);
}

export async function createWorkspace(input: {
  name: string;
  ownerId: string;
}): Promise<Workspace> {
  const db = getDb();
  return db.transaction(async (tx) => {
    const [workspace] = await tx
      .insert(workspaces)
      .values({
        name: input.name.trim(),
        slug: `team-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
        kind: "team",
        ownerId: input.ownerId,
      })
      .returning();
    await tx.insert(memberships).values({
      workspaceId: workspace.id,
      userId: input.ownerId,
      role: "owner",
    });
    await tx.insert(auditEvents).values({
      workspaceId: workspace.id,
      actorId: input.ownerId,
      actorType: "user",
      action: "workspace.created",
      resourceType: "workspace",
      resourceId: workspace.id,
    });
    return workspace;
  });
}

export async function getMembership(userId: string, workspaceId: string) {
  const db = getDb();
  const rows = await db
    .select()
    .from(memberships)
    .where(and(eq(memberships.userId, userId), eq(memberships.workspaceId, workspaceId)))
    .limit(1);
  return rows[0] ?? null;
}

export async function listMembers(workspaceId: string) {
  const db = getDb();
  return db
    .select({
      userId: users.id,
      email: users.email,
      displayName: users.displayName,
      role: memberships.role,
      joinedAt: memberships.createdAt,
    })
    .from(memberships)
    .innerJoin(users, eq(memberships.userId, users.id))
    .where(eq(memberships.workspaceId, workspaceId))
    .orderBy(memberships.createdAt);
}

export async function createWorkspaceInvitation(input: {
  workspaceId: string;
  email: string;
  role: "admin" | "member";
  invitedBy: string;
}): Promise<{ token: string; id: string }> {
  const db = getDb();
  const token = randomToken("ha_inv_");
  const [row] = await db
    .insert(workspaceInvitations)
    .values({
      workspaceId: input.workspaceId,
      email: input.email.trim().toLowerCase(),
      role: input.role,
      tokenHash: sha256(token),
      invitedBy: input.invitedBy,
      expiresAt: new Date(Date.now() + 1000 * 60 * 60 * 24 * 7),
    })
    .returning();
  await db.insert(auditEvents).values({
    workspaceId: input.workspaceId,
    actorId: input.invitedBy,
    actorType: "user",
    action: "workspace.invited",
    resourceType: "invitation",
    resourceId: row.id,
    metadata: { email: input.email, role: input.role },
  });
  return { token, id: row.id };
}

export async function listWorkspaceInvitations(workspaceId: string) {
  const db = getDb();
  return db
    .select({
      id: workspaceInvitations.id,
      email: workspaceInvitations.email,
      role: workspaceInvitations.role,
      expiresAt: workspaceInvitations.expiresAt,
      acceptedAt: workspaceInvitations.acceptedAt,
      createdAt: workspaceInvitations.createdAt,
    })
    .from(workspaceInvitations)
    .where(eq(workspaceInvitations.workspaceId, workspaceId))
    .orderBy(desc(workspaceInvitations.createdAt));
}

export async function findWorkspaceInvitation(token: string) {
  const db = getDb();
  const rows = await db
    .select({ invitation: workspaceInvitations, workspace: workspaces })
    .from(workspaceInvitations)
    .innerJoin(workspaces, eq(workspaceInvitations.workspaceId, workspaces.id))
    .where(eq(workspaceInvitations.tokenHash, sha256(token)))
    .limit(1);
  const row = rows[0];
  if (!row || row.invitation.acceptedAt || row.invitation.expiresAt <= new Date()) return null;
  return { ...row.invitation, workspace: row.workspace };
}

export async function acceptWorkspaceInvitation(input: {
  token: string;
  userId: string;
}): Promise<Workspace> {
  const db = getDb();
  return db.transaction(async (tx) => {
    const rows = await tx
      .select({ invitation: workspaceInvitations, workspace: workspaces })
      .from(workspaceInvitations)
      .innerJoin(workspaces, eq(workspaceInvitations.workspaceId, workspaces.id))
      .where(eq(workspaceInvitations.tokenHash, sha256(input.token)))
      .for("update")
      .limit(1);
    const row = rows[0];
    if (!row || row.invitation.acceptedAt || row.invitation.expiresAt <= new Date()) {
      throw new NotFoundError("Invitation not found or expired");
    }
    const [user] = await tx.select().from(users).where(eq(users.id, input.userId)).limit(1);
    if (!user || user.email !== row.invitation.email) {
      throw new UnauthorizedError("This invitation is for a different email address");
    }
    await tx
      .insert(memberships)
      .values({
        workspaceId: row.workspace.id,
        userId: input.userId,
        role: row.invitation.role,
      })
      .onConflictDoNothing();
    await tx
      .update(workspaceInvitations)
      .set({ acceptedAt: new Date() })
      .where(eq(workspaceInvitations.id, row.invitation.id));
    return row.workspace;
  });
}

export async function revokeSession(token: string): Promise<void> {
  const db = getDb();
  await db.delete(sessions).where(eq(sessions.tokenHash, sha256(token)));
}

export async function updateUserPassword(input: {
  userId: string;
  passwordHash: string;
  keepTokenHash?: string;
  workspaceId?: string;
  actorId?: string;
}): Promise<void> {
  const db = getDb();
  await db.transaction(async (tx) => {
    await tx.update(users).set({ passwordHash: input.passwordHash }).where(eq(users.id, input.userId));
    if (input.keepTokenHash) {
      await tx
        .delete(sessions)
        .where(and(eq(sessions.userId, input.userId), ne(sessions.tokenHash, input.keepTokenHash)));
    } else {
      await tx.delete(sessions).where(eq(sessions.userId, input.userId));
    }
    if (input.workspaceId) {
      await tx.insert(auditEvents).values({
        workspaceId: input.workspaceId,
        actorId: input.actorId ?? input.userId,
        actorType: "user",
        action: "user.password_changed",
        resourceType: "user",
        resourceId: input.userId,
      });
    }
  });
}

export async function createPasswordReset(input: {
  userId: string;
  createdBy: string;
  workspaceId: string;
}): Promise<{ token: string; id: string; expiresAt: Date }> {
  const db = getDb();
  const token = randomToken("ha_reset_");
  const expiresAt = new Date(Date.now() + 60 * 60 * 1000);
  return db.transaction(async (tx) => {
    await tx
      .delete(passwordResets)
      .where(and(eq(passwordResets.userId, input.userId), isNull(passwordResets.usedAt)));
    const [row] = await tx
      .insert(passwordResets)
      .values({
        userId: input.userId,
        tokenHash: sha256(token),
        createdBy: input.createdBy,
        expiresAt,
      })
      .returning();
    await tx.insert(auditEvents).values({
      workspaceId: input.workspaceId,
      actorId: input.createdBy,
      actorType: "user",
      action: "user.password_reset_issued",
      resourceType: "user",
      resourceId: input.userId,
      metadata: { resetId: row.id },
    });
    return { token, id: row.id, expiresAt };
  });
}

export async function findPasswordReset(token: string) {
  const db = getDb();
  const rows = await db
    .select({
      id: passwordResets.id,
      expiresAt: passwordResets.expiresAt,
      email: users.email,
      displayName: users.displayName,
    })
    .from(passwordResets)
    .innerJoin(users, eq(passwordResets.userId, users.id))
    .where(
      and(
        eq(passwordResets.tokenHash, sha256(token)),
        isNull(passwordResets.usedAt),
        sql`${passwordResets.expiresAt} > now()`,
      ),
    )
    .limit(1);
  return rows[0] ?? null;
}

export async function consumePasswordReset(input: {
  token: string;
  passwordHash: string;
}): Promise<User> {
  const db = getDb();
  return db.transaction(async (tx) => {
    const rows = await tx
      .select({ reset: passwordResets, user: users })
      .from(passwordResets)
      .innerJoin(users, eq(passwordResets.userId, users.id))
      .where(eq(passwordResets.tokenHash, sha256(input.token)))
      .for("update")
      .limit(1);
    const row = rows[0];
    if (!row || row.reset.usedAt || row.reset.expiresAt <= new Date()) {
      throw new NotFoundError("Password reset link is invalid or expired");
    }
    const now = new Date();
    await tx.update(users).set({ passwordHash: input.passwordHash }).where(eq(users.id, row.user.id));
    await tx
      .update(passwordResets)
      .set({ usedAt: now })
      .where(eq(passwordResets.id, row.reset.id));
    await tx
      .delete(passwordResets)
      .where(and(eq(passwordResets.userId, row.user.id), isNull(passwordResets.usedAt)));
    await tx.delete(sessions).where(eq(sessions.userId, row.user.id));
    const membership = await tx
      .select({ workspaceId: memberships.workspaceId })
      .from(memberships)
      .where(eq(memberships.userId, row.user.id))
      .limit(1);
    if (membership[0]) {
      await tx.insert(auditEvents).values({
        workspaceId: membership[0].workspaceId,
        actorId: row.user.id,
        actorType: "user",
        action: "user.password_reset_completed",
        resourceType: "user",
        resourceId: row.user.id,
      });
    }
    return row.user;
  });
}

export async function createPat(input: {
  userId: string;
  workspaceId: string;
  name: string;
}): Promise<{ token: string; id: string; hint: string }> {
  const db = getDb();
  const token = randomToken("ha_pat_");
  const hint = tokenHint(token);
  const [row] = await db
    .insert(pats)
    .values({
      userId: input.userId,
      workspaceId: input.workspaceId,
      name: input.name.trim() || "MCP agent",
      tokenHash: sha256(token),
      tokenHint: hint,
    })
    .returning({ id: pats.id });
  return { token, id: row.id, hint };
}

export async function listPats(userId: string) {
  const db = getDb();
  return db
    .select({
      id: pats.id,
      name: pats.name,
      tokenHint: pats.tokenHint,
      scopes: pats.scopes,
      lastUsedAt: pats.lastUsedAt,
      createdAt: pats.createdAt,
      revokedAt: pats.revokedAt,
    })
    .from(pats)
    .where(eq(pats.userId, userId))
    .orderBy(desc(pats.createdAt));
}

export async function revokePat(userId: string, patId: string): Promise<void> {
  const db = getDb();
  await db
    .update(pats)
    .set({ revokedAt: new Date() })
    .where(and(eq(pats.id, patId), eq(pats.userId, userId)));
}

export async function authenticatePat(token: string): Promise<{
  user: User;
  workspace: Workspace;
  patId: string;
  scopes: string[];
} | null> {
  if (!token.startsWith("ha_pat_")) return null;
  const db = getDb();
  const rows = await db
    .select({ pat: pats, user: users, workspace: workspaces })
    .from(pats)
    .innerJoin(users, eq(pats.userId, users.id))
    .innerJoin(workspaces, eq(pats.workspaceId, workspaces.id))
    .where(eq(pats.tokenHash, sha256(token)))
    .limit(1);
  const row = rows[0];
  if (!row) return null;
  if (row.pat.revokedAt) return null;
  if (row.pat.expiresAt && row.pat.expiresAt <= new Date()) return null;

  await db
    .update(pats)
    .set({ lastUsedAt: new Date() })
    .where(eq(pats.id, row.pat.id));

  const scopes = Array.isArray(row.pat.scopes)
    ? row.pat.scopes.filter((scope): scope is string => typeof scope === "string")
    : [];

  return {
    user: row.user,
    workspace: row.workspace,
    patId: row.pat.id,
    scopes,
  };
}

export async function createArtifact(input: {
  workspaceId: string;
  ownerId: string;
  type: ArtifactType;
  title: string;
  description?: string;
  content: unknown;
  via?: "human" | "agent";
}): Promise<ArtifactWithVersion> {
  const db = getDb();
  const content = validateContent(input.type, input.content);
  return db.transaction(async (tx) => {
    const [artifact] = await tx
      .insert(artifacts)
      .values({
        workspaceId: input.workspaceId,
        ownerId: input.ownerId,
        type: input.type,
        title: input.title.trim(),
        description: input.description?.trim() || null,
        visibility: "private",
        currentVersion: 1,
      })
      .returning();
    const [version] = await tx
      .insert(artifactVersions)
      .values({
        artifactId: artifact.id,
        version: 1,
        title: artifact.title,
        content,
        contentHash: contentHash(content),
        createdBy: input.ownerId,
        createdVia: input.via ?? "human",
      })
      .returning();
    await tx.insert(auditEvents).values({
      workspaceId: input.workspaceId,
      actorId: input.ownerId,
      actorType: input.via ?? "human",
      action: "artifact.created",
      resourceType: "artifact",
      resourceId: artifact.id,
      metadata: { type: input.type },
    });
    return { artifact, version };
  });
}

export async function updateArtifact(input: {
  artifactId: string;
  workspaceId: string;
  actorId: string;
  expectedVersion: number;
  title?: string;
  description?: string;
  content?: unknown;
  message?: string;
  via?: "human" | "agent";
}): Promise<ArtifactWithVersion> {
  const db = getDb();
  return db.transaction(async (tx) => {
    const rows = await tx
      .select()
      .from(artifacts)
      .where(
        and(
          eq(artifacts.id, input.artifactId),
          eq(artifacts.workspaceId, input.workspaceId),
          isNull(artifacts.deletedAt),
        ),
      )
      .for("update")
      .limit(1);
    const artifact = rows[0];
    if (!artifact) throw new NotFoundError("Artifact not found");
    assertExpectedVersion(artifact.currentVersion, input.expectedVersion);

    const type = artifact.type as ArtifactType;
    if (!(type in contentSchemas)) throw new NotFoundError("Artifact type not supported");
    const nextContent =
      input.content === undefined
        ? ((await tx
            .select({ content: artifactVersions.content })
            .from(artifactVersions)
            .where(
              and(
                eq(artifactVersions.artifactId, artifact.id),
                eq(artifactVersions.version, artifact.currentVersion),
              ),
            )
            .limit(1))[0]?.content ?? null)
        : validateContent(type, input.content);
    if (!nextContent) throw new NotFoundError("Current version not found");

    const nextVersion = artifact.currentVersion + 1;
    const nextTitle = input.title?.trim() || artifact.title;
    const [version] = await tx
      .insert(artifactVersions)
      .values({
        artifactId: artifact.id,
        version: nextVersion,
        title: nextTitle,
        content: nextContent,
        contentHash: contentHash(nextContent),
        createdBy: input.actorId,
        createdVia: input.via ?? "human",
        message: input.message?.trim() || null,
      })
      .returning();

    const [updated] = await tx
      .update(artifacts)
      .set({
        title: nextTitle,
        description: input.description?.trim() ?? artifact.description,
        currentVersion: nextVersion,
        updatedAt: new Date(),
      })
      .where(eq(artifacts.id, artifact.id))
      .returning();

    await tx.insert(auditEvents).values({
      workspaceId: input.workspaceId,
      actorId: input.actorId,
      actorType: input.via ?? "human",
      action: "artifact.updated",
      resourceType: "artifact",
      resourceId: artifact.id,
      metadata: { version: nextVersion },
    });

    return { artifact: updated, version };
  });
}

export async function listArtifactShares(workspaceId: string, artifactId: string) {
  const db = getDb();
  const owned = await getArtifact(workspaceId, artifactId);
  if (!owned) throw new NotFoundError("Artifact not found");
  return db
    .select({
      id: artifactShares.id,
      userId: artifactShares.userId,
      email: users.email,
      displayName: users.displayName,
      role: artifactShares.role,
      createdAt: artifactShares.createdAt,
    })
    .from(artifactShares)
    .innerJoin(users, eq(artifactShares.userId, users.id))
    .where(eq(artifactShares.artifactId, artifactId))
    .orderBy(artifactShares.createdAt);
}

export async function shareArtifactWithMember(input: {
  workspaceId: string;
  artifactId: string;
  email: string;
  role: "viewer" | "commenter" | "contributor" | "editor";
  actorId: string;
}) {
  const db = getDb();
  const owned = await getArtifact(input.workspaceId, input.artifactId);
  if (!owned) throw new NotFoundError("Artifact not found");
  const member = await db
    .select({ user: users, membership: memberships })
    .from(users)
    .innerJoin(
      memberships,
      and(eq(memberships.userId, users.id), eq(memberships.workspaceId, input.workspaceId)),
    )
    .where(eq(users.email, input.email.trim().toLowerCase()))
    .limit(1);
  if (!member[0]) throw new NotFoundError("No workspace member with this email");
  const userId = member[0].user.id;
  if (userId === input.actorId && owned.artifact.ownerId === userId) {
    throw new NotFoundError("The owner already has full access");
  }
  const [share] = await db
    .insert(artifactShares)
    .values({
      artifactId: input.artifactId,
      userId,
      role: input.role,
      createdBy: input.actorId,
    })
    .onConflictDoUpdate({
      target: [artifactShares.artifactId, artifactShares.userId],
      set: { role: input.role },
    })
    .returning();
  await db.insert(auditEvents).values({
    workspaceId: input.workspaceId,
    actorId: input.actorId,
    actorType: "user",
    action: "artifact.member_shared",
    resourceType: "artifact",
    resourceId: input.artifactId,
    metadata: { userId, role: input.role },
  });
  return share;
}

export async function removeArtifactShare(input: {
  workspaceId: string;
  artifactId: string;
  userId: string;
  actorId: string;
}) {
  const db = getDb();
  const owned = await getArtifact(input.workspaceId, input.artifactId);
  if (!owned) throw new NotFoundError("Artifact not found");
  await db
    .delete(artifactShares)
    .where(and(eq(artifactShares.artifactId, input.artifactId), eq(artifactShares.userId, input.userId)));
  await db.insert(auditEvents).values({
    workspaceId: input.workspaceId,
    actorId: input.actorId,
    actorType: "user",
    action: "artifact.member_unshared",
    resourceType: "artifact",
    resourceId: input.artifactId,
    metadata: { userId: input.userId },
  });
}

export async function getArtifactShareRole(artifactId: string, userId: string): Promise<string | null> {
  const db = getDb();
  const rows = await db
    .select({ role: artifactShares.role })
    .from(artifactShares)
    .where(and(eq(artifactShares.artifactId, artifactId), eq(artifactShares.userId, userId)))
    .limit(1);
  return rows[0]?.role ?? null;
}

export async function listComments(workspaceId: string, artifactId: string) {
  const db = getDb();
  const owned = await getArtifact(workspaceId, artifactId);
  if (!owned) throw new NotFoundError("Artifact not found");
  return db
    .select({
      id: comments.id,
      body: comments.body,
      anchor: comments.anchor,
      createdAt: comments.createdAt,
      resolvedAt: comments.resolvedAt,
      authorName: users.displayName,
      authorId: comments.authorId,
    })
    .from(comments)
    .innerJoin(users, eq(comments.authorId, users.id))
    .where(eq(comments.artifactId, artifactId))
    .orderBy(comments.createdAt);
}

export async function resolveComment(input: {
  workspaceId: string;
  artifactId: string;
  commentId: string;
  actorId: string;
}) {
  const db = getDb();
  const owned = await getArtifact(input.workspaceId, input.artifactId);
  if (!owned) throw new NotFoundError("Artifact not found");
  const rows = await db
    .select()
    .from(comments)
    .where(and(eq(comments.id, input.commentId), eq(comments.artifactId, input.artifactId)))
    .limit(1);
  if (!rows[0]) throw new NotFoundError("Comment not found");
  const [updated] = await db
    .update(comments)
    .set({ resolvedAt: new Date() })
    .where(eq(comments.id, input.commentId))
    .returning();
  return updated;
}

export async function createComment(input: {
  workspaceId: string;
  artifactId: string;
  authorId: string;
  body: string;
  anchor?: unknown;
}) {
  const db = getDb();
  const owned = await getArtifact(input.workspaceId, input.artifactId);
  if (!owned) throw new NotFoundError("Artifact not found");
  const [row] = await db
    .insert(comments)
    .values({
      artifactId: input.artifactId,
      authorId: input.authorId,
      body: input.body.trim(),
      anchor: input.anchor ?? null,
    })
    .returning();
  await db.insert(auditEvents).values({
    workspaceId: input.workspaceId,
    actorId: input.authorId,
    actorType: "user",
    action: "comment.created",
    resourceType: "artifact",
    resourceId: input.artifactId,
    metadata: { commentId: row.id },
  });
  return row;
}

export async function restoreVersion(input: {
  workspaceId: string;
  artifactId: string;
  version: number;
  actorId: string;
}): Promise<ArtifactWithVersion> {
  const db = getDb();
  const result = await getArtifact(input.workspaceId, input.artifactId);
  if (!result) throw new NotFoundError("Artifact not found");
  const rows = await db
    .select()
    .from(artifactVersions)
    .where(
      and(
        eq(artifactVersions.artifactId, input.artifactId),
        eq(artifactVersions.version, input.version),
      ),
    )
    .limit(1);
  const target = rows[0];
  if (!target) throw new NotFoundError("Version not found");
  return updateArtifact({
    artifactId: input.artifactId,
    workspaceId: input.workspaceId,
    actorId: input.actorId,
    expectedVersion: result.artifact.currentVersion,
    title: target.title,
    content: target.content,
    message: `Restored from version ${input.version}`,
    via: "human",
  });
}

export async function softDeleteArtifact(input: {
  workspaceId: string;
  artifactId: string;
  actorId: string;
}): Promise<void> {
  const db = getDb();
  const owned = await getArtifact(input.workspaceId, input.artifactId);
  if (!owned) throw new NotFoundError("Artifact not found");
  await db
    .update(artifacts)
    .set({ deletedAt: new Date() })
    .where(eq(artifacts.id, input.artifactId));
  await db.insert(auditEvents).values({
    workspaceId: input.workspaceId,
    actorId: input.actorId,
    actorType: "user",
    action: "artifact.deleted",
    resourceType: "artifact",
    resourceId: input.artifactId,
  });
}

export async function listArtifacts(workspaceId: string): Promise<Artifact[]> {
  const db = getDb();
  return db
    .select()
    .from(artifacts)
    .where(and(eq(artifacts.workspaceId, workspaceId), isNull(artifacts.deletedAt)))
    .orderBy(desc(artifacts.updatedAt));
}

export async function listArtifactsForUser(workspaceId: string, userId: string): Promise<Artifact[]> {
  const db = getDb();
  const membership = await getMembership(userId, workspaceId);
  const base = and(eq(artifacts.workspaceId, workspaceId), isNull(artifacts.deletedAt));
  if (membership && (membership.role === "owner" || membership.role === "admin")) {
    return db.select().from(artifacts).where(base).orderBy(desc(artifacts.updatedAt));
  }
  const shares = await db
    .select({ artifactId: artifactShares.artifactId })
    .from(artifactShares)
    .where(eq(artifactShares.userId, userId));
  const sharedIds = shares.map((share) => share.artifactId);
  const access = sharedIds.length
    ? or(eq(artifacts.ownerId, userId), inArray(artifacts.id, sharedIds))
    : eq(artifacts.ownerId, userId);
  return db
    .select()
    .from(artifacts)
    .where(and(base, access))
    .orderBy(desc(artifacts.updatedAt));
}

export async function getArtifact(
  workspaceId: string,
  artifactId: string,
): Promise<ArtifactWithVersion | null> {
  const db = getDb();
  const rows = await db
    .select()
    .from(artifacts)
    .where(
      and(
        eq(artifacts.id, artifactId),
        eq(artifacts.workspaceId, workspaceId),
        isNull(artifacts.deletedAt),
      ),
    )
    .limit(1);
  const artifact = rows[0];
  if (!artifact) return null;
  const versions = await db
    .select()
    .from(artifactVersions)
    .where(
      and(
        eq(artifactVersions.artifactId, artifact.id),
        eq(artifactVersions.version, artifact.currentVersion),
      ),
    )
    .limit(1);
  const version = versions[0];
  return version ? { artifact, version } : null;
}

export async function listVersions(workspaceId: string, artifactId: string) {
  const db = getDb();
  const owned = await getArtifact(workspaceId, artifactId);
  if (!owned) throw new NotFoundError("Artifact not found");
  return db
    .select({
      id: artifactVersions.id,
      version: artifactVersions.version,
      title: artifactVersions.title,
      contentHash: artifactVersions.contentHash,
      createdBy: artifactVersions.createdBy,
      createdVia: artifactVersions.createdVia,
      message: artifactVersions.message,
      createdAt: artifactVersions.createdAt,
    })
    .from(artifactVersions)
    .where(eq(artifactVersions.artifactId, artifactId))
    .orderBy(desc(artifactVersions.version));
}

export async function createShareLink(input: {
  workspaceId: string;
  artifactId: string;
  actorId: string;
  versionMode?: "live" | "snapshot";
}): Promise<{ token: string; id: string; url: string }> {
  const db = getDb();
  const owned = await getArtifact(input.workspaceId, input.artifactId);
  if (!owned) throw new NotFoundError("Artifact not found");
  const token = randomToken();
  const [row] = await db
    .insert(shareLinks)
    .values({
      artifactId: input.artifactId,
      tokenHash: sha256(token),
      versionMode: input.versionMode ?? "live",
      version: input.versionMode === "snapshot" ? owned.artifact.currentVersion : null,
      createdBy: input.actorId,
    })
    .returning();
  await db
    .update(artifacts)
    .set({ visibility: "link", updatedAt: new Date() })
    .where(eq(artifacts.id, input.artifactId));
  await db.insert(auditEvents).values({
    workspaceId: input.workspaceId,
    actorId: input.actorId,
    actorType: "user",
    action: "artifact.shared",
    resourceType: "artifact",
    resourceId: input.artifactId,
    metadata: { shareId: row.id, mode: row.versionMode },
  });
  return { token, id: row.id, url: `/s/${token}` };
}

export async function revokeShareLink(input: {
  workspaceId: string;
  shareId: string;
  actorId: string;
}): Promise<void> {
  const db = getDb();
  const rows = await db
    .select({ share: shareLinks, artifact: artifacts })
    .from(shareLinks)
    .innerJoin(artifacts, eq(shareLinks.artifactId, artifacts.id))
    .where(
      and(
        eq(shareLinks.id, input.shareId),
        eq(artifacts.workspaceId, input.workspaceId),
      ),
    )
    .limit(1);
  const row = rows[0];
  if (!row) throw new NotFoundError("Share link not found");
  await db
    .update(shareLinks)
    .set({ revokedAt: new Date() })
    .where(eq(shareLinks.id, input.shareId));
  await db.insert(auditEvents).values({
    workspaceId: input.workspaceId,
    actorId: input.actorId,
    actorType: "user",
    action: "artifact.unshared",
    resourceType: "artifact",
    resourceId: row.artifact.id,
    metadata: { shareId: input.shareId },
  });
}

export async function getPublicArtifact(token: string): Promise<PublicArtifact | null> {
  const db = getDb();
  const rows = await db
    .select({ share: shareLinks, artifact: artifacts })
    .from(shareLinks)
    .innerJoin(artifacts, eq(shareLinks.artifactId, artifacts.id))
    .where(eq(shareLinks.tokenHash, sha256(token)))
    .limit(1);
  const row = rows[0];
  if (!row) return null;
  if (row.share.revokedAt) return null;
  if (row.artifact.deletedAt) return null;

  const versionNumber =
    row.share.versionMode === "snapshot" && row.share.version
      ? row.share.version
      : row.artifact.currentVersion;
  const versionRows = await db
    .select()
    .from(artifactVersions)
    .where(
      and(
        eq(artifactVersions.artifactId, row.artifact.id),
        eq(artifactVersions.version, versionNumber),
      ),
    )
    .limit(1);
  const version = versionRows[0];
  if (!version) return null;
  return { artifact: row.artifact, version, shareId: row.share.id };
}

export async function listShareLinks(workspaceId: string, artifactId: string) {
  const db = getDb();
  const owned = await getArtifact(workspaceId, artifactId);
  if (!owned) throw new NotFoundError("Artifact not found");
  return db
    .select({
      id: shareLinks.id,
      versionMode: shareLinks.versionMode,
      version: shareLinks.version,
      createdAt: shareLinks.createdAt,
      revokedAt: shareLinks.revokedAt,
    })
    .from(shareLinks)
    .where(eq(shareLinks.artifactId, artifactId))
    .orderBy(desc(shareLinks.createdAt));
}

export function parseContent(value: unknown): ArtifactContent {
  return value as ArtifactContent;
}
