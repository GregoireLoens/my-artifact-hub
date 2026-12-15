import { NextResponse } from "next/server";
import { requireRequestAuth } from "@/lib/api-auth";
import { apiError } from "@/lib/http";
import { listOAuthConnections } from "@/lib/oauth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const { user } = await requireRequestAuth(request);
    return NextResponse.json({ connections: await listOAuthConnections(user.id) });
  } catch (error) {
    return apiError(error);
  }
}
