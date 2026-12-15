import Link from "next/link";
import { AppHeader } from "@/components/AppHeader";
import { CreateArtifactForm } from "@/components/CreateArtifactForm";
import { requireSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function NewArtifactPage() {
  const { user, workspace } = await requireSession();
  return (
    <>
      <AppHeader user={user} workspace={workspace} />
      <main className="shell page" style={{ maxWidth: 720 }}>
        <Link href="/" className="muted">← Library</Link>
        <span className="kicker" style={{ display: "block", marginTop: 28 }}>New artifact</span>
        <h1>Start with a blank page.</h1>
        <p className="lede">Create a document, a deck, Markdown, or a sandboxed HTML page.</p>
        <div className="panel" style={{ marginTop: 24 }}>
          <CreateArtifactForm />
        </div>
      </main>
    </>
  );
}
