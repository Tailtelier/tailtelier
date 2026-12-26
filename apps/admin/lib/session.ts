import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { getDb } from "@tailtelier/shared/db";
import { adminAccounts, adminPasskeys } from "@tailtelier/shared/db/schema";
import { env, isAdminAuthConfigured } from "@/lib/env";
import { getAuthOrNull } from "@/lib/auth";
import { isEmailAllowlisted, type AdminAuthMethod } from "@/lib/auth-config";

export type AdminUserSummary = {
  id: string;
  email: string;
  name: string;
  twoFactorEnabled: boolean;
};

export type AdminSessionSummary = {
  id: string;
  token: string;
  expiresAt: Date;
  authMethod: string | null;
};

export type AdminSessionResult =
  | { status: "unconfigured" }
  | { status: "unauthenticated" }
  | { status: "forbidden"; email: string }
  | {
      status: "mfa_required";
      user: AdminUserSummary;
      session: AdminSessionSummary;
      hasPasskey: boolean;
      hasGoogleAccount: boolean;
      hasCredentialAccount: boolean;
    }
  | {
      status: "authenticated";
      user: AdminUserSummary;
      session: AdminSessionSummary;
      mfaMethod: AdminAuthMethod;
      hasPasskey: boolean;
      hasGoogleAccount: boolean;
      hasCredentialAccount: boolean;
    };

export type MfaEvaluation =
  | { ok: true; mfaMethod: AdminAuthMethod }
  | { ok: false };

/**
 * Pure server-side MFA policy check.
 *
 * Access to studio orders, customer messages, photo uploads, and refunds
 * requires an authenticated session backed by MFA:
 * 1. TOTP 2FA enabled on the user (`twoFactorEnabled === true`) AND the
 *    session was not created via a bare password sign-in; OR
 * 2. WebAuthn Passkey authentication (`authMethod === "passkey"`) with at
 *    least one registered passkey still present; OR
 * 3. Google OAuth (`authMethod === "google"`) backed by an allowlisted Google
 *    account.
 *
 * A password-only session (`authMethod === "password"`) NEVER satisfies MFA,
 * even if the user already has a passkey enrolled — preventing a stolen
 * password from bypassing passkey MFA.
 */
export function evaluateAdminMfa(input: {
  twoFactorEnabled: boolean;
  authMethod: string | null | undefined;
  hasPasskey: boolean;
  hasGoogleAccount: boolean;
}): MfaEvaluation {
  const { twoFactorEnabled, authMethod, hasPasskey, hasGoogleAccount } = input;

  // Bare password-only sessions must always complete a second factor or
  // re-authenticate with a passkey.
  if (authMethod === "password") {
    return { ok: false };
  }

  if (authMethod === "passkey" && hasPasskey) {
    return { ok: true, mfaMethod: "passkey" };
  }

  if (authMethod === "google" && hasGoogleAccount) {
    return { ok: true, mfaMethod: "google" };
  }

  if (twoFactorEnabled) {
    return {
      ok: true,
      mfaMethod: authMethod === "backup_code" ? "backup_code" : "totp",
    };
  }

  return { ok: false };
}

/**
 * Resolve and validate the current admin session directly against Neon
 * Postgres (no cookie cache), enforce `ADMIN_ALLOWED_EMAILS`, and evaluate
 * server-side MFA completion.
 */
export async function getAdminSession(
  requestHeaders: Headers
): Promise<AdminSessionResult> {
  if (!isAdminAuthConfigured(env)) {
    return { status: "unconfigured" };
  }

  const auth = getAuthOrNull();
  if (!auth) {
    return { status: "unconfigured" };
  }

  const result = await auth.api.getSession({
    headers: requestHeaders,
  });

  if (!result?.session || !result?.user) {
    return { status: "unauthenticated" };
  }

  const user: AdminUserSummary = {
    id: result.user.id,
    email: result.user.email,
    name: result.user.name,
    twoFactorEnabled: Boolean(
      (result.user as { twoFactorEnabled?: boolean | null }).twoFactorEnabled
    ),
  };

  if (!isEmailAllowlisted(user.email, env.ADMIN_ALLOWED_EMAILS)) {
    return { status: "forbidden", email: user.email };
  }

  const rawSession = result.session as {
    id: string;
    token: string;
    expiresAt: Date | string;
    authMethod?: string | null;
  };

  const session: AdminSessionSummary = {
    id: rawSession.id,
    token: rawSession.token,
    expiresAt:
      rawSession.expiresAt instanceof Date
        ? rawSession.expiresAt
        : new Date(rawSession.expiresAt),
    authMethod: rawSession.authMethod ?? null,
  };

  const db = getDb();
  const [passkeys, accounts] = await Promise.all([
    db
      .select({ id: adminPasskeys.id })
      .from(adminPasskeys)
      .where(eq(adminPasskeys.userId, user.id))
      .limit(1),
    db
      .select({ providerId: adminAccounts.providerId })
      .from(adminAccounts)
      .where(eq(adminAccounts.userId, user.id)),
  ]);

  const hasPasskey = passkeys.length > 0;
  const hasGoogleAccount = accounts.some((a) => a.providerId === "google");
  const hasCredentialAccount = accounts.some(
    (a) => a.providerId === "credential"
  );

  const mfa = evaluateAdminMfa({
    twoFactorEnabled: user.twoFactorEnabled,
    authMethod: session.authMethod,
    hasPasskey,
    hasGoogleAccount,
  });

  if (!mfa.ok) {
    return {
      status: "mfa_required",
      user,
      session,
      hasPasskey,
      hasGoogleAccount,
      hasCredentialAccount,
    };
  }

  return {
    status: "authenticated",
    user,
    session,
    mfaMethod: mfa.mfaMethod,
    hasPasskey,
    hasGoogleAccount,
    hasCredentialAccount,
  };
}

/**
 * Alias matching the API naming used by route handlers and server guards.
 */
export async function requireAdminSession(
  requestHeaders: Headers
): Promise<AdminSessionResult> {
  return getAdminSession(requestHeaders);
}

/**
 * Server Component guard for protected admin pages (`/orders`, `/orders/[id]`,
 * `/security`). Fails closed when unconfigured/revoked, bounces unauthenticated
 * users to `/login?from=...`, and bounces un-MFA'd sessions to `/mfa-setup`.
 */
export async function requireAdminPageSession(currentPath: string) {
  const result = await getAdminSession(await headers());

  if (result.status === "unconfigured") {
    notFound();
  }

  if (result.status === "unauthenticated") {
    const params = new URLSearchParams();
    if (currentPath && currentPath !== "/") {
      params.set("from", currentPath);
    }
    const qs = params.toString();
    redirect(qs ? `/login?${qs}` : "/login");
  }

  if (result.status === "forbidden") {
    redirect("/login?error=forbidden");
  }

  if (result.status === "mfa_required") {
    const params = new URLSearchParams();
    if (currentPath && currentPath !== "/") {
      params.set("from", currentPath);
    }
    const qs = params.toString();
    redirect(qs ? `/mfa-setup?${qs}` : "/mfa-setup");
  }

  return result;
}
