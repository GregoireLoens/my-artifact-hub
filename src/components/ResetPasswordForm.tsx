"use client";

import { apiFetch } from "@/lib/client";
import { useState } from "react";
import Link from "next/link";

export function ResetPasswordForm({ token, email }: { token: string; email: string }) {
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    if (password !== confirmPassword) {
      setError("The passwords do not match.");
      return;
    }
    setBusy(true);
    try {
      const response = await apiFetch(`/api/auth/reset/${encodeURIComponent(token)}`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data?.error?.message ?? "Could not reset the password.");
        return;
      }
      setDone(true);
    } catch {
      setError("Network error. Try again.");
    } finally {
      setBusy(false);
    }
  }

  if (done) {
    return (
      <div className="panel" style={{ width: "min(460px, 100%)" }}>
        <span className="kicker">Password reset</span>
        <h1 style={{ fontSize: "2rem" }}>Password updated.</h1>
        <p className="lede">You can now sign in with your new password.</p>
        <Link className="button" href="/login">Go to sign in</Link>
      </div>
    );
  }

  return (
    <div className="panel" style={{ width: "min(460px, 100%)" }}>
      <span className="kicker">Password reset</span>
      <h1 style={{ fontSize: "2rem" }}>Choose a new password.</h1>
      <p className="lede">
        Account: <strong>{email}</strong>. Use at least 12 characters.
      </p>
      <form className="form" onSubmit={submit}>
        <div className="field">
          <label htmlFor="reset-password">New password</label>
          <input
            className="input"
            id="reset-password"
            type="password"
            autoComplete="new-password"
            minLength={12}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
          />
        </div>
        <div className="field">
          <label htmlFor="reset-confirm">Confirm new password</label>
          <input
            className="input"
            id="reset-confirm"
            type="password"
            autoComplete="new-password"
            minLength={12}
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
            required
          />
        </div>
        {error ? <div className="error">{error}</div> : null}
        <button className="button" type="submit" disabled={busy}>
          {busy ? "Updating…" : "Set new password"}
        </button>
      </form>
    </div>
  );
}
