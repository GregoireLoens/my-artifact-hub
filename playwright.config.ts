import { defineConfig, devices } from "@playwright/test";

const runClientIp =
  process.env.E2E_CLIENT_IP ??
  `198.51.100.${Math.floor(Math.random() * 200) + 1}-${Date.now()}`;

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: false,
  workers: 1,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? "github" : "list",
  use: {
    baseURL: process.env.E2E_BASE_URL ?? "http://localhost:3000",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    extraHTTPHeaders: { "x-forwarded-for": runClientIp },
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
});
