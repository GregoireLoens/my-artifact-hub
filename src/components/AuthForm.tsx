"use client";

import { apiFetch } from "@/lib/client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

export function AuthForm({ mode, next }: { mode: "login" | "register"; next?: string }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setBusy(true);
    const form = new FormData(event.currentTarget);
    const payload = {
      email: String(form.get("email") ?? ""),
      password: String(form.get("password") ?? ""),
      ...(mode === "register"
        ? { displayName: String(form.get("displayName") ?? "") }
        : {}),
    };
    try {
      const response = await apiFetch(`/api/auth/${mode}`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data?.error?.message ?? "Something went wrong.");
        return;
      }
      const target = next && next.startsWith("/") && !next.startsWith("//") ? next : "/";
      router.push(target);
      router.refresh();
    } catch {
      setError("Network error. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="form" onSubmit={submit}>
      {mode === "register" ? (
        <div className="field">
          <label htmlFor="displayName">Your name</label>
          <input
            className="input"
            id="displayName"
            name="displayName"
            autoComplete="name"
            required
            maxLength={80}
          />
        </div>
      ) : null}
      <div className="field">
        <label htmlFor="email">Email</label>
        <input
          className="input"
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
        />
      </div>
      <div className="field">
        <label htmlFor="password">Password</label>
        <input
          className="input"
          id="password"
          name="password"
          type="password"
          autoComplete={mode === "login" ? "current-password" : "new-password"}
          required
          minLength={mode === "register" ? 12 : undefined}
        />
        {mode === "register" ? (
          <span className="hint">At least 12 characters. Argon2id hashing.</span>
        ) : null}
      </div>
      {error ? <div className="error">{error}</div> : null}
      <button className="button" type="submit" disabled={busy}>
        {busy ? "Please wait…" : mode === "login" ? "Sign in" : "Create workspace"}
      </button>
      <p className="hint">
        {mode === "login" ? (
          <>
            New here? <Link href="/register">Create an account</Link>.
          </>
        ) : (
          <>
            Already have an account? <Link href="/login">Sign in</Link>.
          </>
        )}
      </p>
    </form>
  );
}
