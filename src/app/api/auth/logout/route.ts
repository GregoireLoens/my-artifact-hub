import { NextResponse } from "next/server";
import { assertSameOrigin, destroySession } from "@/lib/auth";
import { apiError } from "@/lib/http";
import { assertCsrf } from "@/lib/csrf";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    assertCsrf(request);
    await destroySession();
    return NextResponse.json({ ok: true });
  } catch (error) {
    return apiError(error);
  }
}
