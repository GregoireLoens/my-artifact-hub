import { NextResponse, type NextRequest } from "next/server";

const CSRF_COOKIE = "ha_csrf";

export function proxy(request: NextRequest) {
  const existing = request.cookies.get(CSRF_COOKIE)?.value;
  const response = NextResponse.next();
  if (!existing) {
    const token = `${crypto.randomUUID()}${crypto.randomUUID()}`.replace(/-/g, "");
    const secure = (process.env.PUBLIC_BASE_URL ?? "http://localhost:3000").startsWith("https://");
    response.cookies.set(CSRF_COOKIE, token, {
      httpOnly: false,
      sameSite: "lax",
      secure,
      path: "/",
      maxAge: 60 * 60 * 24 * 365,
    });
  }
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|robots.txt).*)"],
};
