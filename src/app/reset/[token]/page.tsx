import Link from "next/link";
import type { Metadata } from "next";
import { ResetPasswordForm } from "@/components/ResetPasswordForm";
import { findPasswordReset } from "@/lib/repository";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Reset password · Home Artifact",
  robots: { index: false, follow: false, nocache: true },
};

type Params = { params: Promise<{ token: string }> };

export default async function ResetPasswordPage({ params }: Params) {
  const { token } = await params;
  const reset = await findPasswordReset(token);
  if (!reset) {
    return (
      <main className="shell" style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: "40px 0" }}>
        <div className="panel" style={{ width: "min(460px, 100%)" }}>
          <span className="kicker">Password reset</span>
          <h1 style={{ fontSize: "2rem" }}>This reset link is invalid or expired.</h1>
          <p className="lede">Ask an instance administrator to generate a new link.</p>
          <Link className="button" href="/login">Back to sign in</Link>
        </div>
      </main>
    );
  }
  return (
    <main className="shell" style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: "40px 0" }}>
      <ResetPasswordForm token={token} email={reset.email} />
    </main>
  );
}
