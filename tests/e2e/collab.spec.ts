import { test, expect } from "@playwright/test";
import { createDoc, registerUser } from "./helpers";

test("two tabs edit the same Doc live through Yjs", async ({ page, context }) => {
  await registerUser(page);
  const title = `Collab doc ${Date.now()}`;
  const artifactId = await createDoc(page, title);
  await expect(page.getByText("Live · 1 editor")).toBeVisible();

  const second = await context.newPage();
  await second.goto(`/artifacts/${artifactId}/edit`);
  await expect(second.getByText("Live · 2 editors")).toBeVisible();

  const text = `# ${title}\n\nPropagated live from tab one.`;
  await page.getByRole("textbox", { name: "Markdown" }).fill(text);
  await expect(second.getByRole("heading", { name: title }).last()).toBeVisible();
  await expect(second.getByText("Propagated live from tab one.", { exact: true })).toBeVisible();
  await expect(page.getByText(/Autosaved as version 2/)).toBeVisible({ timeout: 10_000 });

  await page.getByRole("link", { name: "View" }).click();
  await expect(page).toHaveURL(new RegExp(`/artifacts/${artifactId}$`));
  await expect(page.getByText("Propagated live from tab one.", { exact: true })).toBeVisible();
  await second.close();
});

test("two tabs edit Slides live and autosave a version", async ({ page, context }) => {
  await registerUser(page);
  const title = `Collab slides ${Date.now()}`;
  await page.goto("/artifacts/new");
  await page.getByLabel("Type").selectOption("slides");
  await page.getByLabel("Title").fill(title);
  await page.getByRole("button", { name: "Create artifact" }).click();
  await expect(page).toHaveURL(/\/artifacts\/[^/]+\/edit$/);
  const artifactId = page.url().match(/\/artifacts\/([^/]+)\/edit$/)?.[1];
  if (!artifactId) throw new Error("Artifact id missing from editor URL");
  await expect(page.getByText("Live · 1 editor")).toBeVisible();

  const second = await context.newPage();
  await second.goto(`/artifacts/${artifactId}/edit`);
  await expect(second.getByText("Live · 2 editors")).toBeVisible();

  await page.getByPlaceholder("Slide title").first().fill("Live slide title");
  await expect(second.getByPlaceholder("Slide title").first()).toHaveValue("Live slide title");
  await expect(page.getByText(/Autosaved as version 2/)).toBeVisible({ timeout: 10_000 });

  await page.getByRole("link", { name: "View" }).click();
  await expect(page).toHaveURL(new RegExp(`/artifacts/${artifactId}$`));
  await expect(page.getByRole("heading", { name: "Live slide title" })).toBeVisible();
  await second.close();
});
