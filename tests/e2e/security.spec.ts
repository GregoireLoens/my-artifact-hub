import { test, expect } from "@playwright/test";
import { registerUser } from "./helpers";

test("cookie-authenticated mutations require CSRF token and matching origin", async ({ page, context }) => {
  await registerUser(page);
  const base = process.env.E2E_BASE_URL ?? "http://localhost:3000";
  const csrf = (await context.cookies()).find((cookie) => cookie.name === "ha_csrf")?.value ?? "";
  expect(csrf.length).toBeGreaterThan(20);

  const payload = {
    type: "markdown",
    title: "CSRF probe",
    content: { kind: "markdown", markdown: "# Probe" },
  };
  const withoutToken = await context.request.post(`${base}/api/artifacts`, {
    headers: { Origin: base },
    data: payload,
  });
  expect(withoutToken.status()).toBe(403);
  expect((await withoutToken.json()).error.code).toBe("csrf_invalid");

  const wrongOrigin = await context.request.post(`${base}/api/artifacts`, {
    headers: { Origin: "https://evil.example", "x-csrf-token": csrf },
    data: payload,
  });
  expect(wrongOrigin.status()).toBe(403);
  expect((await wrongOrigin.json()).error.code).toBe("invalid_origin");

  const allowed = await context.request.post(`${base}/api/artifacts`, {
    headers: { Origin: base, "x-csrf-token": csrf },
    data: payload,
  });
  expect(allowed.status()).toBe(201);
});
