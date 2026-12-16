import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/AuthForm";
import { optionalSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; reset?: string }> }) {
  const { next, reset } = await searchParams;
  const session = await optionalSession();
  if (session) redirect(next && next.startsWith("/") && !next.startsWith("//") ? next : "/");

  return (
    <main className="shell" style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: "40px 0" }}>
      <div className="panel" style={{ width: "min(440px, 100%)" }}>
        <Link href="/" className="brand" style={{ display: "flex", width: "fit-content", marginBottom: 26 }}>
          <span className="brand-mark">HA</span>
          Home Artifact
        </Link>
        <span className="kicker" style={{ display: "block" }}>Welcome back</span>
        <h1 style={{ fontSize: "2.2rem" }}>Sign in.</h1>
        <p className="lede" style={{ fontSize: "0.92rem" }}>Your artifacts and agent tokens are waiting.</p>
        {reset ? (
          <div className="success" style={{ marginBottom: 14 }}>
            Password updated. Sign in with your new password.
          </div>
        ) : null}
        <AuthForm mode="login" next={next} />
      </div>
    </main>
  );
}
