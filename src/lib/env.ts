import { z } from "zod";

const schema = z.object({
  DATABASE_URL: z.string().min(1).optional(),
  PUBLIC_BASE_URL: z.string().url().default("http://localhost:3000"),
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  OAUTH_DCR_ENABLED: z
    .string()
    .optional()
    .transform((value) => value !== "false")
    .default(true),
  OAUTH_DCR_TOKEN: z.string().optional(),
});

export type AppEnv = z.infer<typeof schema>;

let cached: AppEnv | null = null;

export function env(): AppEnv {
  if (!cached) {
    cached = schema.parse({
      DATABASE_URL: process.env.DATABASE_URL,
      PUBLIC_BASE_URL: process.env.PUBLIC_BASE_URL,
      NODE_ENV: process.env.NODE_ENV,
      OAUTH_DCR_ENABLED: process.env.OAUTH_DCR_ENABLED,
      OAUTH_DCR_TOKEN: process.env.OAUTH_DCR_TOKEN,
    });
  }
  return cached;
}

export function requireDatabaseUrl(): string {
  const value = env().DATABASE_URL;
  if (!value) {
    throw new Error("DATABASE_URL is not configured");
  }
  return value;
}

export function publicUrl(path: string): string {
  return new URL(path, env().PUBLIC_BASE_URL).toString();
}
