import { NextResponse } from "next/server";
import { revokeOAuthToken } from "@/lib/oauth";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const contentType = request.headers.get("content-type") ?? "";
  if (!contentType.includes("application/x-www-form-urlencoded")) {
    return NextResponse.json({ error: "invalid_request" }, { status: 400 });
  }
  const form = await request.formData();
  const token = String(form.get("token") ?? "");
  if (token) await revokeOAuthToken(token);
  return new NextResponse(null, { status: 200 });
}
