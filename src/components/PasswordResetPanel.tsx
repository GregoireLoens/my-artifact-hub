"use client";

import { apiFetch } from "@/lib/client";
import { useState } from "react";

export function PasswordResetPanel() {
  const [email, setEmail] = useState("");
  const [url, setUrl] = useState<string | null>(null);
  const [expiresAt, setExpiresAt] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    setUrl(null);
    setExpiresAt(null);
    setCopied(false);
    try {
      const response = await apiFetch("/api/admin/password-resets", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data?.error?.message ?? "Could not create the reset link.");
        return;
      }
      setUrl(data.reset.url);
      setExpiresAt(data.reset.expiresAt);
    } catch {
      setError("Network error. Try again.");
    } finally {
      setBusy(false);
    }
  }

  async function copy() {
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setError("Could not copy. Select the URL and copy it manually.");
    }
  }

  return (
    <div className="panel">
      <h2>Password reset link</h2>
      <p className="hint" style={{ marginTop: 0 }}>
        Generate a one-time link for an account that cannot sign in. Deliver it out of band; it
        expires after one hour and is shown only once.
      </p>
      <form className="form" onSubmit={submit}>
        <div className="field">
          <label htmlFor="reset-email">Account email</label>
          <input
            className="input"
            id="reset-email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />
        </div>
        {url ? (
          <div className="share-url">
            <input
              className="input mono"
              readOnly
              value={url}
              aria-label="Password reset URL"
              onFocus={(event) => event.currentTarget.select()}
            />
            <button className="button small secondary" type="button" onClick={copy}>
              {copied ? "Copied" : "Copy"}
            </button>
          </div>
        ) : null}
        {url && expiresAt ? (
          <p className="hint" style={{ margin: 0 }}>
            Expires {new Date(expiresAt).toLocaleString()}. Using it revokes all sessions for that account.
          </p>
        ) : null}
        {error ? <div className="error">{error}</div> : null}
        <button className="button" type="submit" disabled={busy}>
          {busy ? "Generating…" : "Generate reset link"}
        </button>
      </form>
    </div>
  );
}
