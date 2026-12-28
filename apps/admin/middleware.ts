import { NextResponse, type NextRequest } from "next/server";
import { env, isAdminAuthConfigured } from "@/lib/env";
import {
  getAdminCookieConfig,
  getAdminSessionCookie,
} from "@/lib/auth-config";
import {
  ADMIN_NONCE_HEADER,
  buildAdminCsp,
  generateCspNonce,
} from "@/lib/csp";
import { applyAdminResponseHeaders } from "@/lib/security-headers";

// Edge-safe admin portal gate + per-request CSP nonce plumbing. Middleware
// generates a fresh nonce for each document request (forwarded to Next.js via
// `x-nonce` and `Content-Security-Policy` request headers so framework scripts
// and Emotion styles receive the nonce) and checks only for the presence of
// the Better Auth session cookie (no database calls on the Edge). Full
// revocable session verification, allowlist checks, and MFA enforcement run
// server-side in Server Components (`requireAdminPageSession`), tRPC
// (`adminProcedure`), and API route handlers (`/api/photo/upload`).
export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const nonce = generateCspNonce();
  const csp = buildAdminCsp(nonce, {
    isDev: env.NODE_ENV === "development",
  });

  const requestHeaders = new Headers(req.headers);
  requestHeaders.set(ADMIN_NONCE_HEADER, nonce);
  requestHeaders.set("Content-Security-Policy", csp);

  const nextWithCsp = () =>
    applyAdminResponseHeaders(
      NextResponse.next({ request: { headers: requestHeaders } }),
      { csp }
    );

  if (!isAdminAuthConfigured(env)) {
    // Admin auth unconfigured: fail closed so the portal is unreachable.
    return applyAdminResponseHeaders(
      new NextResponse("Not found", { status: 404 }),
      { csp }
    );
  }

  if (
    pathname === "/login" ||
    pathname === "/mfa-setup" ||
    pathname === "/reset-password"
  ) {
    return nextWithCsp();
  }

  const cookieConfig = getAdminCookieConfig(env);
  const sessionCookie = getAdminSessionCookie(req.cookies, cookieConfig);

  if (sessionCookie) {
    // The portal has no page at the bare root path — send it to the order list.
    if (pathname === "/") {
      return applyAdminResponseHeaders(
        NextResponse.redirect(new URL("/orders", req.url)),
        { csp }
      );
    }
    return nextWithCsp();
  }

  const loginUrl = new URL("/login", req.url);
  // Preserve where the user was headed so login can bounce them back.
  if (pathname !== "/") {
    loginUrl.searchParams.set("from", pathname);
  }
  return applyAdminResponseHeaders(NextResponse.redirect(loginUrl), { csp });
}

export const config = {
  // Match all paths except API routes (including `/api/auth/*`, `/api/trpc/*`,
  // and `/api/photo/upload`), Next internals, and files with an extension.
  // Intentionally does NOT exclude `next-router-prefetch` so unauthenticated
  // prefetch requests cannot bypass the edge session gate.
  matcher: ["/((?!api|_next|_vercel|.*\\..*).*)"],
};
