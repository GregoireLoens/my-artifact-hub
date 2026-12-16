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

test("PostgreSQL-backed rate limiter blocks repeated failed logins", async ({ page, context }) => {
  await registerUser(page);
  const base = process.env.E2E_BASE_URL ?? "http://localhost:3000";
  const csrf = (await context.cookies()).find((cookie) => cookie.name === "ha_csrf")?.value ?? "";
  const clientIp = `198.51.100.${Math.floor(Math.random() * 200) + 1}-${Date.now()}`;
  const headers = {
    Origin: base,
    "x-csrf-token": csrf,
    "x-forwarded-for": clientIp,
  };
  for (let attempt = 0; attempt < 30; attempt += 1) {
    const response = await context.request.post(`${base}/api/auth/login`, {
      headers,
      data: { email: "nobody@example.com", password: "wrong-password" },
    });
    expect(response.status()).toBe(401);
  }
  const blocked = await context.request.post(`${base}/api/auth/login`, {
    headers,
    data: { email: "nobody@example.com", password: "wrong-password" },
  });
  expect(blocked.status()).toBe(429);
  expect((await blocked.json()).error.code).toBe("rate_limited");
  expect(blocked.headers()["retry-after"]).toBeTruthy();
  expect(blocked.headers()["x-ratelimit-remaining"]).toBe("0");
});
