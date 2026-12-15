import { z } from "zod";

export const artifactTypes = ["html", "markdown", "doc", "slides"] as const;
export type ArtifactType = (typeof artifactTypes)[number];

export const artifactTypeSchema = z.enum(artifactTypes);

const titleSchema = z.string().trim().min(1).max(200);
const descriptionSchema = z.string().trim().max(1000).optional();

const htmlContentSchema = z.object({
  kind: z.literal("html"),
  html: z.string().min(1).max(2_000_000),
});

const markdownContentSchema = z.object({
  kind: z.literal("markdown"),
  markdown: z.string().min(1).max(2_000_000),
});

const docContentSchema = z.object({
  kind: z.literal("doc"),
  markdown: z.string().min(1).max(2_000_000),
});

const slideSchema = z.object({
  title: z.string().trim().max(200).default(""),
  body: z.string().max(20_000).default(""),
});

const slidesContentSchema = z.object({
  kind: z.literal("slides"),
  slides: z.array(slideSchema).min(1).max(100),
});

export const contentSchemas = {
  html: htmlContentSchema,
  markdown: markdownContentSchema,
  doc: docContentSchema,
  slides: slidesContentSchema,
} satisfies Record<ArtifactType, z.ZodType>;

export type ArtifactContent = z.infer<
  (typeof contentSchemas)[ArtifactType]
>;

export const createArtifactSchema = z.object({
  type: artifactTypeSchema,
  title: titleSchema,
  description: descriptionSchema,
  content: z.unknown(),
});

export const updateArtifactSchema = z.object({
  expectedVersion: z.number().int().positive(),
  title: titleSchema.optional(),
  description: descriptionSchema,
  content: z.unknown().optional(),
  message: z.string().trim().max(500).optional(),
});

export function validateContent(type: ArtifactType, content: unknown): ArtifactContent {
  const parsed = contentSchemas[type].safeParse(content);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    throw new ContentValidationError(
      issue?.message ? `${issue.path.join(".")}: ${issue.message}` : "Invalid content",
    );
  }
  return parsed.data as ArtifactContent;
}

export function validateCreateInput(input: unknown) {
  const parsed = createArtifactSchema.safeParse(input);
  if (!parsed.success) {
    throw new ContentValidationError(parsed.error.issues[0]?.message ?? "Invalid input");
  }
  return {
    ...parsed.data,
    content: validateContent(parsed.data.type, parsed.data.content),
  };
}

export function validateUpdateInput(input: unknown) {
  const parsed = updateArtifactSchema.safeParse(input);
  if (!parsed.success) {
    throw new ContentValidationError(parsed.error.issues[0]?.message ?? "Invalid input");
  }
  return parsed.data;
}

export class ContentValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ContentValidationError";
  }
}

export class VersionConflictError extends Error {
  currentVersion: number;
  constructor(currentVersion: number) {
    super("The artifact has changed since the expected version.");
    this.name = "VersionConflictError";
    this.currentVersion = currentVersion;
  }
}

export function assertExpectedVersion(current: number, expected: number): void {
  if (current !== expected) {
    throw new VersionConflictError(current);
  }
}

export function contentKindFor(type: ArtifactType): ArtifactContent["kind"] {
  return type;
}

export function artifactTypeLabel(type: ArtifactType): string {
  switch (type) {
    case "html":
      return "HTML";
    case "markdown":
      return "Markdown";
    case "doc":
      return "Document";
    case "slides":
      return "Slides";
  }
}

export function safeArtifactType(value: string): ArtifactType | null {
  return artifactTypeSchema.safeParse(value).success ? (value as ArtifactType) : null;
}
