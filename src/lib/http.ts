import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { ContentValidationError, VersionConflictError } from "@/domain/artifact";
import { ForbiddenError, NotFoundError, UnauthorizedError } from "@/lib/repository";
import { publicUrl } from "@/lib/env";
import { CsrfError } from "@/lib/csrf";

export function json(data: unknown, init?: ResponseInit) {
  return NextResponse.json(data, init);
}

export function apiError(error: unknown): NextResponse {
  if (error instanceof VersionConflictError) {
    return NextResponse.json(
      {
        error: {
          code: "version_conflict",
          message: error.message,
          currentVersion: error.currentVersion,
        },
      },
      { status: 409 },
    );
  }
  if (error instanceof ContentValidationError) {
    return NextResponse.json(
      { error: { code: "invalid_input", message: error.message } },
      { status: 400 },
    );
  }
  if (error instanceof ForbiddenError) {
    return NextResponse.json(
      { error: { code: "forbidden", message: error.message } },
      { status: 403 },
    );
  }
  if (error instanceof NotFoundError) {
    return NextResponse.json(
      { error: { code: "not_found", message: error.message } },
      { status: 404 },
    );
  }
  if (error instanceof UnauthorizedError) {
    return NextResponse.json(
      { error: { code: "unauthorized", message: error.message } },
      { status: 401 },
    );
  }
  if (error instanceof ZodError) {
    return NextResponse.json(
      {
        error: {
          code: "invalid_input",
          message: error.issues[0]?.message ?? "Invalid input",
        },
      },
      { status: 400 },
    );
  }
  if (error instanceof CsrfError) {
    return NextResponse.json(
      { error: { code: "csrf_invalid", message: "CSRF token missing or invalid." } },
      { status: 403 },
    );
  }
  if (error instanceof Error && error.message === "INVALID_ORIGIN") {
    return NextResponse.json(
      { error: { code: "invalid_origin", message: "Origin not allowed" } },
      { status: 403 },
    );
  }
  console.error(error);
  return NextResponse.json(
    { error: { code: "internal_error", message: "Internal server error" } },
    { status: 500 },
  );
}

export function artifactUrl(artifactId: string): string {
  return publicUrl(`/artifacts/${artifactId}`);
}

export function shareUrl(token: string): string {
  return publicUrl(`/s/${token}`);
}

export function serializeArtifact(input: {
  artifact: {
    id: string;
    type: string;
    title: string;
    description: string | null;
    visibility: string;
    currentVersion: number;
    createdAt: Date;
    updatedAt: Date;
  };
  version: { version: number; contentHash: string; createdAt: Date };
}) {
  return {
    id: input.artifact.id,
    type: input.artifact.type,
    title: input.artifact.title,
    description: input.artifact.description,
    visibility: input.artifact.visibility,
    version: input.artifact.currentVersion,
    contentHash: input.version.contentHash,
    url: artifactUrl(input.artifact.id),
    createdAt: input.artifact.createdAt.toISOString(),
    updatedAt: input.artifact.updatedAt.toISOString(),
  };
}
