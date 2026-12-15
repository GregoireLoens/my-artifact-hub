import { NextResponse } from "next/server";
import { requireRequestAuth } from "@/lib/api-auth";
import { apiError } from "@/lib/http";
import { listVersions } from "@/lib/repository";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string }> };

export async function GET(request: Request, context: Context) {
  try {
    const { workspace } = await requireRequestAuth(request);
    const { id } = await context.params;
    return NextResponse.json({ versions: await listVersions(workspace.id, id) });
  } catch (error) {
    return apiError(error);
  }
}
