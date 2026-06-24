import { NextResponse, type NextRequest } from "next/server";
import { env } from "@/lib/env";
import { ADMIN_COOKIE, verifyAdminSession } from "@/lib/admin/auth";

// Gate the studio admin portal. The login page itself is always reachable;
// everything else under /admin requires a valid session cookie.
//
// When ADMIN_PASSWORD is unset the portal does not exist — we 404 the routes so
// an unconfigured deployment exposes no admin surface at all, matching the way
// Stripe / database / email features simply switch off when not configured.
export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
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

export const config = {
  matcher: ["/admin/:path*"],
};
