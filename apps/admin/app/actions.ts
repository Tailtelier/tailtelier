"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { env } from "@/lib/env";
import {
  ADMIN_COOKIE,
  ADMIN_SESSION_TTL_MS,
  createAdminSession,
} from "@/lib/auth";
import { safeReturnTo } from "@/lib/return-to";

// Server Actions backing the admin sign-in / sign-out forms.

// Whether the cookie should carry the Secure flag, inferred from the proxy's
// forwarded protocol (set in production, absent over plain http in dev).
async function isSecureRequest(): Promise<boolean> {
  return (await headers()).get("x-forwarded-proto") === "https";
}

export async function loginAction(formData: FormData): Promise<void> {
  const password = env.ADMIN_PASSWORD;
  // With no password configured the portal is off (middleware also 404s it).
  if (!password) redirect("/login");

  const submitted = String(formData.get("password") ?? "");
  const from = safeReturnTo(formData.get("from"));

  if (submitted !== password) {
    const params = new URLSearchParams({ error: "1" });
    if (from !== "/orders") params.set("from", from);
    redirect(`/login?${params.toString()}`);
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
  redirect("/login");
}
