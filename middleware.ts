import { NextResponse, type NextRequest } from "next/server";
import createMiddleware from "next-intl/middleware";
import { env } from "@/lib/env";
import { ADMIN_COOKIE, verifyAdminSession } from "@/lib/admin/auth";
import { routing } from "@/i18n/routing";

const intlMiddleware = createMiddleware(routing);

// Two concerns share one middleware, branched by path:
//
// 1. `/admin/*` — the studio auth gate (locale-agnostic). Runs FIRST and
//    returns before next-intl ever sees the request, so admin never gets a
//    locale prefix, redirect, or locale-detection cookie.
// 2. Everything else — next-intl's locale routing for the storefront.
//
// The matcher below already excludes `api`, Next internals, and dotted static
// files, so those are reached without locale rewriting.
export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  if (pathname.startsWith("/admin")) {
    const password = env.ADMIN_PASSWORD;

    if (!password) {
      // Admin disabled: the portal does not exist at all.
      return new NextResponse("Not found", { status: 404 });
    }

    if (pathname === "/admin/login") {
      return NextResponse.next();
    }

    const token = req.cookies.get(ADMIN_COOKIE)?.value;
    const ok = await verifyAdminSession(token, password, Date.now());
    if (ok) {
      // The portal has no page at the bare /admin path — send it to the list.
      if (pathname === "/admin") {
        return NextResponse.redirect(new URL("/admin/orders", req.url));
      }
      return NextResponse.next();
    }

    const loginUrl = new URL("/admin/login", req.url);
    // Preserve where the user was headed so login can bounce them back.
    loginUrl.searchParams.set("from", pathname);
    return NextResponse.redirect(loginUrl);
  }

  return intlMiddleware(req);
}

export const config = {
  // Match all paths except API routes, Next internals, and files with an
  // extension (static assets like /icon.png, /sitemap.xml, /robots.txt).
  matcher: ["/((?!api|_next|_vercel|.*\\..*).*)"],
};
