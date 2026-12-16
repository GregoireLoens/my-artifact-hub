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
  await second.close();
});
