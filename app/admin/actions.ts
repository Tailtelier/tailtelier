"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { env } from "@/lib/env";
import {
  ADMIN_COOKIE,
  ADMIN_SESSION_TTL_MS,
  createAdminSession,
  timingSafeEqual,
} from "@/lib/admin/auth";

// Server Actions backing the admin sign-in / sign-out forms. Auth lives here
// (rather than tRPC) because it deals in HTTP primitives tRPC deliberately
// hides — setting an httpOnly cookie and redirecting — and because a Server
// Action keeps the forms working without client JavaScript.

// Only ever redirect back to an internal admin path, so a crafted `from` can't
// turn login into an open redirect.
function safeReturnTo(from: FormDataEntryValue | null): string {
  if (
    typeof from === "string" &&
    from.startsWith("/admin") &&
    !from.startsWith("/admin/login")
  ) {
    return from;
  }
  return "/admin/orders";
}

// Whether the cookie should carry the Secure flag, inferred from the proxy's
// forwarded protocol (set in production, absent over plain http in dev).
async function isSecureRequest(): Promise<boolean> {
  return (await headers()).get("x-forwarded-proto") === "https";
}

export async function loginAction(formData: FormData): Promise<void> {
  const password = env.ADMIN_PASSWORD;
  // With no password configured the portal is off (middleware also 404s it).
  if (!password) redirect("/admin/login");

  const submitted = String(formData.get("password") ?? "");
  const from = safeReturnTo(formData.get("from"));

  // Constant-time compare so login doesn't leak the password via response
  // timing, mirroring the signature check in verifyAdminSession.
  if (!timingSafeEqual(submitted, password)) {
    const params = new URLSearchParams({ error: "1" });
    if (from !== "/admin/orders") params.set("from", from);
    redirect(`/admin/login?${params.toString()}`);
  }

  const token = await createAdminSession(password, Date.now());
  (await cookies()).set(ADMIN_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: await isSecureRequest(),
    path: "/",
    maxAge: Math.floor(ADMIN_SESSION_TTL_MS / 1000),
  });

  redirect(from);
}

export async function logoutAction(): Promise<void> {
  (await cookies()).set(ADMIN_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: await isSecureRequest(),
    path: "/",
    maxAge: 0,
  });
  redirect("/admin/login");
}
