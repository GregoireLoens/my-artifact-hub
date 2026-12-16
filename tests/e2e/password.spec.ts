import { test, expect } from "@playwright/test";
import { Pool } from "pg";
import { registerUser, testContextOptions, uniqueEmail } from "./helpers";

const databaseUrl =
  process.env.DATABASE_URL ?? "postgres://homeartifact:homeartifact@localhost:5432/homeartifact";

test("signed-in user can change password and sign in with the new one", async ({ page }) => {
  const creds = await registerUser(page);
  const newPassword = "new-correct-horse-battery";
  await page.goto("/settings");
  await page.getByLabel("Current password").fill(creds.password);
  await page.getByLabel("New password", { exact: true }).fill(newPassword);
  await page.getByLabel("Confirm new password").fill(newPassword);
  await page.getByRole("button", { name: "Update password" }).click();
  await expect(page.getByText("Password updated. Other sessions")).toBeVisible();

  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/login$/);
  await page.getByLabel("Email").fill(creds.email);
  await page.getByLabel("Password").fill(newPassword);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("heading", { name: "Library" })).toBeVisible();
});

test("instance administrator issues a one-time password reset link", async ({ page, browser }) => {
  const admin = await registerUser(page);
  const pool = new Pool({ connectionString: databaseUrl });
  try {
    await pool.query("update users set is_instance_admin = true where email = $1", [admin.email]);
  } finally {
    await pool.end();
  }

  const targetEmail = uniqueEmail("reset-target");
  const targetContext = await browser.newContext(testContextOptions);
  const targetPage = await targetContext.newPage();
  await registerUser(targetPage, { email: targetEmail, name: "Reset Target" });
  await targetContext.close();

  await page.goto("/admin");
  await expect(page.getByRole("heading", { name: "Administration." })).toBeVisible();
  await page.getByLabel("Account email").fill(targetEmail);
  await page.getByRole("button", { name: "Generate reset link" }).click();
  const resetInput = page.getByLabel("Password reset URL");
  await expect(resetInput).toBeVisible();
  const resetUrl = await resetInput.inputValue();
  expect(resetUrl).toContain("/reset/");

  const resetContext = await browser.newContext(testContextOptions);
  const resetPage = await resetContext.newPage();
  await resetPage.goto(resetUrl);
  await expect(resetPage.getByRole("heading", { name: "Choose a new password." })).toBeVisible();
  const newPassword = "reset-correct-horse-battery";
  await resetPage.getByLabel("New password", { exact: true }).fill(newPassword);
  await resetPage.getByLabel("Confirm new password").fill(newPassword);
  await resetPage.getByRole("button", { name: "Set new password" }).click();
  await expect(resetPage.getByRole("heading", { name: "Password updated." })).toBeVisible();

  const reused = await resetPage.goto(resetUrl);
  expect(reused?.status()).toBe(200);
  await expect(
    resetPage.getByRole("heading", { name: "This reset link is invalid or expired." }),
  ).toBeVisible();

  await resetPage.getByRole("link", { name: "Back to sign in" }).click();
  await resetPage.getByLabel("Email").fill(targetEmail);
  await resetPage.getByLabel("Password").fill(newPassword);
  await resetPage.getByRole("button", { name: "Sign in" }).click();
  await expect(resetPage.getByRole("heading", { name: "Library" })).toBeVisible();
  await resetContext.close();
});
