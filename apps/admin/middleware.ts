import { NextResponse, type NextRequest } from "next/server";
import { env } from "@/lib/env";
import { ADMIN_COOKIE, verifyAdminSession } from "@/lib/auth";
import { applyAdminResponseHeaders } from "@/lib/security-headers";

// Studio admin auth gate. The entire origin is the admin portal, so every
// non-API, non-static path outside `/login` requires a valid admin session.
export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const password = env.ADMIN_PASSWORD;

  if (!password) {
    // Admin disabled: the portal does not exist at all.
    return applyAdminResponseHeaders(
      new NextResponse("Not found", { status: 404 })
    );
  }

  if (pathname === "/login") {
    return applyAdminResponseHeaders(NextResponse.next());
  }

  const token = req.cookies.get(ADMIN_COOKIE)?.value;
  const ok = await verifyAdminSession(token, password, Date.now());
  if (ok) {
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
  // Match all paths except API routes, Next internals, and files with an
  // extension (e.g. /robots.txt, static assets).
  matcher: ["/((?!api|_next|_vercel|.*\\..*).*)"],
};
