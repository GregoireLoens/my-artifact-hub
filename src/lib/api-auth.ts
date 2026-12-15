import { UnauthorizedError } from "@/lib/repository";
import { sessionFromRequest } from "@/lib/auth";

export async function requireRequestAuth(request: Request) {
  const auth = await sessionFromRequest(request);
  if (!auth) throw new UnauthorizedError("Authentication required");
  return auth;
}
