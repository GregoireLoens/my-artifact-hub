import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/AuthForm";
import { optionalSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function RegisterPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  const session = await optionalSession();
  if (session) redirect(next && next.startsWith("/") && !next.startsWith("//") ? next : "/");

  return (
    <main className="shell" style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: "40px 0" }}>
      <div className="panel" style={{ width: "min(440px, 100%)" }}>
        <Link href="/" className="brand" style={{ display: "flex", width: "fit-content", marginBottom: 26 }}>
          <span className="brand-mark">HA</span>
          Home Artifact
        </Link>
        <span className="kicker" style={{ display: "block" }}>First run</span>
        <h1 style={{ fontSize: "2.2rem" }}>Create your workspace.</h1>
        <p className="lede" style={{ fontSize: "0.92rem" }}>
          The first account becomes the instance administrator. Invitations and team roles come next.
        </p>
        <AuthForm mode="register" next={next} />
      </div>
    </main>
  );
}
