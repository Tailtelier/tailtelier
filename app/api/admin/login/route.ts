import { NextResponse, type NextRequest } from "next/server";
import { env } from "@/lib/env";
import {
  ADMIN_COOKIE,
  ADMIN_SESSION_TTL_MS,
  createAdminSession,
} from "@/lib/admin/auth";

// Only ever redirect back to an internal admin path, so a crafted `from` can't
// turn login into an open redirect.
function safeReturnTo(from: string | null): string {
  if (from && from.startsWith("/admin") && !from.startsWith("/admin/login")) {
    return from;
  }
  return "/admin/orders";
}

export async function POST(req: NextRequest) {
  const password = env.ADMIN_PASSWORD;
  // Mirrors the middleware: with no password configured the portal is off.
  if (!password) {
    return new NextResponse("Not found", { status: 404 });
  }

  const form = await req.formData();
  const submitted = String(form.get("password") ?? "");
  const from = safeReturnTo(
    typeof form.get("from") === "string" ? (form.get("from") as string) : null
  );

  if (submitted !== password) {
    const back = new URL("/admin/login", req.url);
    back.searchParams.set("error", "1");
    if (from !== "/admin/orders") back.searchParams.set("from", from);
    return NextResponse.redirect(back, { status: 303 });
  }

  const token = await createAdminSession(password, Date.now());
  const res = NextResponse.redirect(new URL(from, req.url), { status: 303 });
  res.cookies.set(ADMIN_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: req.nextUrl.protocol === "https:",
    path: "/",
    maxAge: Math.floor(ADMIN_SESSION_TTL_MS / 1000),
  });
  return res;
}
