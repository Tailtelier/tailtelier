import { NextResponse, type NextRequest } from "next/server";
import { env, isAdminAuthConfigured } from "@/lib/env";
import {
  getAdminCookieConfig,
  getAdminSessionCookie,
} from "@/lib/auth-config";
import { applyAdminResponseHeaders } from "@/lib/security-headers";

// Edge-safe admin portal gate. Middleware checks only for the presence of the
// Better Auth session cookie (no database calls on the Edge). Full revocable
// session verification, allowlist checks, and MFA enforcement run server-side
// in Server Components (`requireAdminPageSession`), tRPC (`adminProcedure`),
// and API route handlers (`/api/photo/upload`).
export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  if (!isAdminAuthConfigured(env)) {
    // Admin auth unconfigured: fail closed so the portal is unreachable.
    return applyAdminResponseHeaders(
      new NextResponse("Not found", { status: 404 })
    );
  }

  if (
    pathname === "/login" ||
    pathname === "/mfa-setup" ||
    pathname === "/reset-password"
  ) {
    return applyAdminResponseHeaders(NextResponse.next());
  }

  const cookieConfig = getAdminCookieConfig(env);
  const sessionCookie = getAdminSessionCookie(req.cookies, cookieConfig);

  if (sessionCookie) {
    // The portal has no page at the bare root path — send it to the order list.
    if (pathname === "/") {
      return applyAdminResponseHeaders(
        NextResponse.redirect(new URL("/orders", req.url))
      );
    }
    return applyAdminResponseHeaders(NextResponse.next());
  }

  const loginUrl = new URL("/login", req.url);
  // Preserve where the user was headed so login can bounce them back.
  if (pathname !== "/") {
    loginUrl.searchParams.set("from", pathname);
  }
  return applyAdminResponseHeaders(NextResponse.redirect(loginUrl));
}

export const config = {
  // Match all paths except API routes (including `/api/auth/*`, `/api/trpc/*`,
  // and `/api/photo/upload`), Next internals, and files with an extension.
  matcher: ["/((?!api|_next|_vercel|.*\\..*).*)"],
};
