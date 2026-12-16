import { test, expect } from "@playwright/test";
import { createDoc, registerUser, testContextOptions } from "./helpers";

test("register, create a doc, edit, save, share publicly and comment", async ({ page, browser }) => {
  await registerUser(page);
  const title = `E2E document ${Date.now()}`;
  const artifactId = await createDoc(page, title);

  const editor = page.getByRole("textbox", { name: "Markdown" });
  await expect(page.getByText("Live · 1 editor")).toBeVisible();
  await editor.fill(`# ${title}\n\nInitial content from Playwright.`);
  await expect(page.getByRole("heading", { name: title }).last()).toBeVisible();
  await page.getByRole("button", { name: "Save version" }).first().click();
  await expect(page.getByText(/Saved as version/)).toBeVisible();

  await page.getByRole("link", { name: "View" }).click();
  await expect(page).toHaveURL(new RegExp(`/artifacts/${artifactId}$`));
  await expect(page.getByRole("heading", { name: title }).first()).toBeVisible();

  await page.getByRole("button", { name: "Create link" }).click();
  const shareInput = page.getByLabel("Public share URL");
  await expect(shareInput).toBeVisible();
  const shareUrl = await shareInput.inputValue();
  expect(shareUrl).toContain("/s/");

  const publicContext = await browser.newContext(testContextOptions);
  const publicPage = await publicContext.newPage();
  const response = await publicPage.goto(shareUrl);
  expect(response?.status()).toBe(200);
  await expect(publicPage.getByText("Public unlisted")).toBeVisible();
  await expect(publicPage.getByRole("heading", { name: title }).first()).toBeVisible();
  await expect(publicPage.getByText("Initial content from Playwright.")).toBeVisible();
  await publicContext.close();

  await page.getByLabel("Add a comment").fill("Looks good from E2E.");
  await page.getByRole("button", { name: "Comment", exact: true }).click();
  await expect(page.getByText("Looks good from E2E.")).toBeVisible();
});
