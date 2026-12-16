"use client";

function csrfToken(): string | null {
  if (typeof document === "undefined") return null;
  for (const part of document.cookie.split(";")) {
    const index = part.indexOf("=");
    if (index === -1) continue;
    if (part.slice(0, index).trim() === "ha_csrf") {
      return decodeURIComponent(part.slice(index + 1).trim());
    }
  }
  return null;
}

export async function apiFetch(input: RequestInfo | URL, init: RequestInit = {}): Promise<Response> {
  const method = (init.method ?? "GET").toUpperCase();
  const headers = new Headers(init.headers);
  if (!["GET", "HEAD", "OPTIONS"].includes(method)) {
    if (!headers.has("content-type") && typeof init.body === "string") {
      headers.set("content-type", "application/json");
    }
    const token = csrfToken();
    if (token) headers.set("x-csrf-token", token);
  }
  return fetch(input, { ...init, headers });
}
