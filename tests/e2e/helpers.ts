import { expect, type Page } from "@playwright/test";

export const testClientIp =
  process.env.E2E_CLIENT_IP ??
  `198.51.100.${Math.floor(Math.random() * 200) + 1}-${Date.now()}`;

export const testContextOptions = {
  extraHTTPHeaders: { "x-forwarded-for": testClientIp },
};

export function uniqueEmail(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@example.com`;
}

export async function registerUser(page: Page, input?: { email?: string; password?: string; name?: string }) {
  const email = input?.email ?? uniqueEmail("e2e");
  const password = input?.password ?? "correct-horse-battery";
  const name = input?.name ?? "E2E User";
  await page.goto("/register");
  await page.getByLabel("Your name").fill(name);
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Create workspace" }).click();
  await expect(page.getByRole("heading", { name: "Library" })).toBeVisible();
  return { email, password, name };
}

export async function createDoc(page: Page, title: string) {
  await page.goto("/artifacts/new");
  await page.getByLabel("Type").selectOption("doc");
  await page.getByLabel("Title").fill(title);
  await page.getByRole("button", { name: "Create artifact" }).click();
  await expect(page).toHaveURL(/\/artifacts\/[^/]+\/edit$/);
  const id = page.url().match(/\/artifacts\/([^/]+)\/edit$/)?.[1];
  if (!id) throw new Error("Artifact id missing from editor URL");
  return id;
}
