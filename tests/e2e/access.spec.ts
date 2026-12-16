import { test, expect } from "@playwright/test";
import { createDoc, registerUser, testContextOptions, uniqueEmail } from "./helpers";

test("workspace invitation and per-artifact roles: viewer, commenter, editor, removal", async ({ page, browser }) => {
  const base = process.env.E2E_BASE_URL ?? "http://localhost:3000";
  await registerUser(page);
  const title = `Access doc ${Date.now()}`;
  const artifactId = await createDoc(page, title);
  await expect(page.getByText("Live · 1 editor")).toBeVisible();
  await page.getByRole("textbox", { name: "Markdown" }).fill(`# ${title}\n\nInitial content from Playwright.`);
  await page.getByRole("button", { name: "Save version" }).first().click();
  await expect(page.getByText(/Saved as version/)).toBeVisible();
  await page.getByRole("link", { name: "View" }).click();
  await expect(page).toHaveURL(new RegExp(`/artifacts/${artifactId}$`));

  const teammateEmail = uniqueEmail("teammate");
  await page.goto("/team");
  await page.getByLabel("Email").fill(teammateEmail);
  await page.getByRole("button", { name: "Create invitation" }).click();
  const inviteInput = page.locator(".share-panel input.mono");
  await expect(inviteInput).toBeVisible();
  const inviteUrl = await inviteInput.inputValue();

  const teammateContext = await browser.newContext(testContextOptions);
  const teammatePage = await teammateContext.newPage();
  await registerUser(teammatePage, { email: teammateEmail, name: "Teammate" });
  await teammatePage.goto(inviteUrl);
  await expect(teammatePage.getByRole("heading", { name: /Join .* workspace/ })).toBeVisible();
  await teammatePage.getByRole("button", { name: "Accept invitation" }).click();
  await expect(teammatePage.getByRole("heading", { name: "Library" })).toBeVisible();

  // Private artifacts are not listed and cannot be opened before a direct share.
  await expect(teammatePage.getByText(title)).toHaveCount(0);
  const denied = await teammatePage.goto(`${base}/artifacts/${artifactId}`);
  expect(denied?.status()).toBe(404);

  // Owner shares as Viewer.
  await page.goto(`${base}/artifacts/${artifactId}`);
  await page.getByLabel("Member email").fill(teammateEmail);
  await page.getByLabel("Artifact role").selectOption("viewer");
  await page.getByRole("button", { name: "Share", exact: true }).click();
  await expect(page.locator(".row").filter({ hasText: teammateEmail }).getByText("viewer")).toBeVisible();

  await teammatePage.goto(`${base}/artifacts/${artifactId}`);
  await expect(teammatePage.getByRole("heading", { name: title }).first()).toBeVisible();
  await expect(teammatePage.getByText("Read only")).toBeVisible();
  await expect(teammatePage.getByRole("link", { name: "Edit" })).toHaveCount(0);
  await expect(teammatePage.getByLabel("Add a comment")).toHaveCount(0);

  const cookieHeader = (await teammateContext.cookies()).map((cookie) => `${cookie.name}=${cookie.value}`).join("; ");
  const csrf = (await teammateContext.cookies()).find((cookie) => cookie.name === "ha_csrf")?.value ?? "";
  const viewerComment = await teammateContext.request.post(`${base}/api/artifacts/${artifactId}/comments`, {
    headers: { Cookie: cookieHeader, Origin: base, "x-csrf-token": csrf },
    data: { body: "Viewer must not comment" },
  });
  expect(viewerComment.status()).toBe(403);

  // Owner upgrades to Commenter.
  await page.getByLabel("Member email").fill(teammateEmail);
  await page.getByLabel("Artifact role").selectOption("commenter");
  await page.getByRole("button", { name: "Share", exact: true }).click();
  await expect(page.locator(".row").filter({ hasText: teammateEmail }).getByText("commenter")).toBeVisible();

  await teammatePage.reload();
  const commentBox = teammatePage.getByLabel("Add a comment");
  await expect(commentBox).toBeVisible();

  // Anchor a comment on selected document text.
  await teammatePage.evaluate(() => {
    const content = document.querySelector(".doc-content");
    if (!content) throw new Error("Document content missing");
    const walker = document.createTreeWalker(content, NodeFilter.SHOW_TEXT);
    let node: Node | null = null;
    while ((node = walker.nextNode())) {
      if (node.textContent?.includes("Initial content from Playwright.")) break;
      node = null;
    }
    if (!node) throw new Error("Anchor text node missing");
    const text = node.textContent ?? "";
    const start = text.indexOf("Initial content from Playwright.");
    const range = document.createRange();
    range.setStart(node, start);
    range.setEnd(node, start + "Initial content from Playwright.".length);
    const selection = window.getSelection();
    selection?.removeAllRanges();
    selection?.addRange(range);
    content.dispatchEvent(new MouseEvent("mouseup", { bubbles: true }));
  });
  await expect(teammatePage.getByText("Anchored: “Initial content from Playwright.”")).toBeVisible();
  await commentBox.fill("Commenter feedback");
  await teammatePage.getByRole("button", { name: "Comment", exact: true }).click();
  const commentCard = teammatePage.locator(".card").filter({ hasText: "Commenter feedback" });
  await expect(commentCard).toBeVisible();
  await expect(commentCard.getByText("Anchored: “Initial content from Playwright.”")).toBeVisible();

  // Owner upgrades to Editor.
  await page.getByLabel("Member email").fill(teammateEmail);
  await page.getByLabel("Artifact role").selectOption("editor");
  await page.getByRole("button", { name: "Share", exact: true }).click();
  await expect(page.locator(".row").filter({ hasText: teammateEmail }).getByText("editor")).toBeVisible();

  await teammatePage.goto(`${base}/artifacts/${artifactId}/edit`);
  await expect(teammatePage.getByRole("heading", { name: title }).first()).toBeVisible();
  await teammatePage.getByRole("textbox", { name: "Markdown" }).fill(`# ${title}\n\nEdited by the artifact editor.`);
  await teammatePage.getByRole("button", { name: "Save version" }).first().click();
  await expect(teammatePage.getByText(/Saved as version/)).toBeVisible();

  // Owner removes the direct share.
  await page.goto(`${base}/artifacts/${artifactId}`);
  await page.locator(".row").filter({ hasText: teammateEmail }).getByRole("button", { name: "Remove" }).click();
  await expect(page.locator(".row").filter({ hasText: teammateEmail })).toHaveCount(0);
  const removed = await teammatePage.goto(`${base}/artifacts/${artifactId}`);
  expect(removed?.status()).toBe(404);
  await teammateContext.close();
});
