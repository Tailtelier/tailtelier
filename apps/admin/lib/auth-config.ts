import type { Env } from "@/lib/env";

// Edge-safe authentication configuration shared between `middleware.ts` (Edge
// runtime) and `lib/auth.ts` (Node runtime). Keeping this module free of
// database or Node-only imports ensures the middleware and Better Auth server
// always agree on the exact cookie prefix and name without pulling DB drivers
// into the Edge bundle.

export const ADMIN_COOKIE_BASE_PREFIX = "tailtelier_admin";
export const ADMIN_SESSION_COOKIE_KEY = "session_token";

// 8-hour studio working session. Stored server-side in Postgres so any session
// can be revoked immediately (cookieCache is disabled).
export const ADMIN_SESSION_TTL_SECONDS = 8 * 60 * 60;
export const ADMIN_SESSION_UPDATE_AGE_SECONDS = 30 * 60;

export type AdminAuthMethod =
  | "password"
  | "totp"
  | "backup_code"
  | "passkey"
  | "google";

/**
 * Determine whether cookies should use the `__Host-` prefix and `Secure` flag.
 *
 * - When `BETTER_AUTH_URL` is configured, follow its scheme (`https://` ->
 *   `__Host-` + `Secure`; `http://` -> plain HTTP local dev cookie).
 * - When `BETTER_AUTH_URL` is unset (e.g. Vercel Preview deployments on
 *   `https://*.vercel.app`), default to `__Host-` + `Secure` in production.
 */
export function shouldUseHostCookies(
  config: Pick<Env, "BETTER_AUTH_URL" | "NODE_ENV">
): boolean {
  if (config.BETTER_AUTH_URL) {
    return config.BETTER_AUTH_URL.startsWith("https://");
  }
  return config.NODE_ENV === "production";
}

export type AdminCookieAttributes = {
  httpOnly: true;
  secure: boolean;
  sameSite: "strict" | "lax";
  path: "/";
};

export type AdminCookieConfig = {
  useHostPrefix: boolean;
  cookiePrefix: string;
  sessionCookieName: string;
  sessionCookieAttributes: AdminCookieAttributes;
  oauthStateCookieAttributes: AdminCookieAttributes;
};

/**
 * Build the cookie prefix, session cookie name, and attributes.
 *
 * In HTTPS/production:
 * - Cookie name starts with `__Host-` (`__Host-tailtelier_admin.session_token`)
 * - Attributes are `HttpOnly; Secure; SameSite=Lax; Path=/` with NO `Domain`
 *   (RFC 6265bis requirements for `__Host-` cookies).
 * - `SameSite=Lax` still blocks cross-site POST/fetch/iframe CSRF while
 *   allowing top-level GET navigations and reloads — required for Safari
 *   (whose `FrameLoader::reload()` preserves a cross-site `isSameSite=false`
 *   disposition on tabs entered via Vercel Deployment Protection SSO or
 *   external links across SPA `history.pushState` transitions), Google OAuth
 *   redirect callbacks, and deep links into the portal.
 */
export function getAdminCookieConfig(
  config: Pick<Env, "BETTER_AUTH_URL" | "NODE_ENV">
): AdminCookieConfig {
  const useHostPrefix = shouldUseHostCookies(config);
  const cookiePrefix = useHostPrefix
    ? `__Host-${ADMIN_COOKIE_BASE_PREFIX}`
    : ADMIN_COOKIE_BASE_PREFIX;

  return {
    useHostPrefix,
    cookiePrefix,
    sessionCookieName: `${cookiePrefix}.${ADMIN_SESSION_COOKIE_KEY}`,
    sessionCookieAttributes: {
      httpOnly: true,
      secure: useHostPrefix,
      sameSite: "lax",
      path: "/",
    },
    oauthStateCookieAttributes: {
      httpOnly: true,
      secure: useHostPrefix,
      sameSite: "lax",
      path: "/",
    },
  };
}

/**
 * Edge-safe session cookie reader that strictly matches the configured admin
 * session cookie name (`__Host-tailtelier_admin.session_token` in HTTPS/prod,
 * `tailtelier_admin.session_token` over plain HTTP in local dev).
 */
export function getAdminSessionCookie(
  cookies: { get(name: string): { value: string } | undefined },
  cookieConfig: Pick<AdminCookieConfig, "sessionCookieName">
): string | null {
  const value = cookies.get(cookieConfig.sessionCookieName)?.value;
  return value && value.length > 0 ? value : null;
}

/**
 * Check whether an email address is on the configured studio admin allowlist.
 * Fails closed whenever the allowlist is empty or the email is missing.
 */
export function isEmailAllowlisted(
  email: string | null | undefined,
  allowedEmails: readonly string[]
): boolean {
  if (!email || allowedEmails.length === 0) return false;
  const normalized = email.trim().toLowerCase();
  if (!normalized) return false;
  return allowedEmails.includes(normalized);
}

export const ADMIN_PASSWORD_MIN_LENGTH = 12;
export const ADMIN_PASSWORD_MAX_LENGTH = 128;
export const ADMIN_PASSWORD_RESET_TTL_SECONDS = 30 * 60;

const VALID_ADMIN_AUTH_METHODS = new Set<string>([
  "password",
  "totp",
  "backup_code",
  "passkey",
  "google",
]);

function isValidAdminAuthMethod(value: unknown): value is AdminAuthMethod {
  return typeof value === "string" && VALID_ADMIN_AUTH_METHODS.has(value);
}

/**
 * Strict database-backed rate-limit rules applied across all serverless
 * instances via Better Auth's `admin_rate_limits` Postgres table.
 *
 * Keys are paths relative to Better Auth's `/api/auth` basePath.
 */
export const ADMIN_RATE_LIMIT_RULES = {
  "/sign-in/email": { window: 60, max: 5 },
  "/sign-in/social": { window: 60, max: 10 },
  "/two-factor/verify-totp": { window: 60, max: 5 },
  "/two-factor/verify-backup-code": { window: 300, max: 3 },
  "/passkey/generate-authenticate-options": { window: 60, max: 10 },
  "/passkey/verify-authentication": { window: 60, max: 5 },
  "/request-password-reset": { window: 300, max: 3 },
  "/reset-password": { window: 300, max: 5 },
  "/change-password": { window: 60, max: 5 },
} as const;

/**
 * Map a Better Auth endpoint context to the authentication method that created
 * the session, used by the server-side MFA gate.
 */
export function deriveAuthMethodFromContext(
  context: {
    path?: string;
    params?: Record<string, string | undefined>;
    context?: {
      session?: {
        session?: Record<string, unknown> | null;
      } | null;
    };
  } | null
): AdminAuthMethod | undefined {
  const path = context?.path;
  if (!path) return undefined;
  if (path === "/two-factor/verify-totp") return "totp";
  if (path === "/two-factor/verify-backup-code") return "backup_code";
  if (
    path === "/passkey/verify-authentication" ||
    path === "/passkey/verify-registration"
  ) {
    return "passkey";
  }
  if (
    path === "/callback/google" ||
    (path === "/callback/:id" && context?.params?.id === "google")
  ) {
    return "google";
  }
  if (path === "/sign-in/email" || path === "/two-factor/disable") {
    return "password";
  }
  // When `changePassword` rotates the caller's session (`revokeOtherSessions:
  // true`), preserve the caller's existing verified authMethod so passkey/TOTP
  // sessions aren't downgraded to `null` (and password-only sessions are never
  // upgraded).
  if (path === "/change-password") {
    const existing = context?.context?.session?.session?.authMethod;
    if (isValidAdminAuthMethod(existing)) {
      return existing;
    }
  }
  return undefined;
}

export type MfaEvaluation =
  | { ok: true; mfaMethod: AdminAuthMethod }
  | { ok: false };

/**
 * Pure server-side MFA policy check using an explicit allowlist.
 *
 * Access to studio orders, customer messages, photo uploads, refunds, and
 * authenticated account/session management requires an active session backed
 * by a verified MFA factor:
 * 1. WebAuthn Passkey authentication (`authMethod === "passkey"`) with at
 *    least one registered passkey still present; OR
 * 2. Google OAuth (`authMethod === "google"`) backed by a linked Google
 *    account; OR
 * 3. TOTP 2FA enabled on the user (`twoFactorEnabled === true`) AND the
 *    session explicitly completed `"totp"` or `"backup_code"` verification.
 *
 * Bare password sessions (`authMethod === "password"`), `null`, `undefined`,
 * and any unrecognized `authMethod` values NEVER satisfy MFA — preventing a
 * stolen password or unverified session from bypassing MFA.
 */
export function evaluateAdminMfa(input: {
  twoFactorEnabled: boolean;
  authMethod: string | null | undefined;
  hasPasskey: boolean;
  hasGoogleAccount: boolean;
}): MfaEvaluation {
  const { twoFactorEnabled, authMethod, hasPasskey, hasGoogleAccount } = input;

  if (authMethod === "passkey" && hasPasskey) {
    return { ok: true, mfaMethod: "passkey" };
  }

  if (authMethod === "google" && hasGoogleAccount) {
    return { ok: true, mfaMethod: "google" };
  }

  if (
    twoFactorEnabled &&
    (authMethod === "totp" || authMethod === "backup_code")
  ) {
    return { ok: true, mfaMethod: authMethod };
  }

  return { ok: false };
}

/**
 * Whether an admin account already has at least one MFA factor enrolled
 * (TOTP 2FA, a registered WebAuthn passkey, or a linked Google account).
 */
export function hasEnrolledAdminMfaFactor(input: {
  twoFactorEnabled: boolean;
  hasPasskey: boolean;
  hasGoogleAccount: boolean;
}): boolean {
  return input.twoFactorEnabled || input.hasPasskey || input.hasGoogleAccount;
}

/**
 * Better Auth paths that an active, un-MFA'd session (e.g., a password-only
 * session before MFA completion) is always permitted to invoke:
 * - Session inspection and sign-out
 * - Completing authentication with an existing Passkey or Google OAuth
 * - Public sign-in, password reset, and health/error routes
 */
export const MFA_PENDING_ALLOWED_AUTH_PATHS: ReadonlySet<string> = new Set([
  "/ok",
  "/error",
  "/get-session",
  "/sign-out",
  "/sign-in/email",
  "/sign-in/social",
  "/callback/:id",
  "/callback/google",
  "/passkey/generate-authenticate-options",
  "/passkey/verify-authentication",
  "/request-password-reset",
  "/reset-password/:token",
  "/reset-password",
]);

/**
 * Better Auth paths permitted for an un-MFA'd session ONLY during first-time
 * MFA onboarding, when the admin account has ZERO enrolled MFA factors
 * (`!twoFactorEnabled && !hasPasskey && !hasGoogleAccount`).
 *
 * Once any MFA factor exists on the account, these paths are forbidden for
 * un-MFA'd sessions so a stolen password cannot enroll an attacker-controlled
 * passkey or TOTP secret and elevate the session.
 */
export const FIRST_TIME_MFA_ENROLLMENT_AUTH_PATHS: ReadonlySet<string> =
  new Set([
    "/two-factor/enable",
    "/two-factor/verify-totp",
    "/passkey/generate-register-options",
    "/passkey/verify-registration",
  ]);

export type UnverifiedAuthEndpointDecision =
  | { allowed: true }
  | { allowed: false; reason: "mfa_required" | "factor_already_enrolled" };

/**
 * Normalize a Better Auth route path by removing trailing slashes (except `/`).
 */
export function normalizeAuthPath(path: string | null | undefined): string {
  if (!path) return "";
  return path.length > 1 ? path.replace(/\/+$/, "") : path;
}

/**
 * Pure policy decision for whether an active session that has NOT passed
 * `evaluateAdminMfa` may invoke a given Better Auth endpoint.
 *
 * Uses a default-deny posture: every authenticated account/session management
 * endpoint (password change, session listing/revocation, passkey management,
 * 2FA disable/backup-code/TOTP-URI, account linking/unlinking, user profile
 * mutation, etc.) is blocked until MFA is verified. First-time factor
 * enrollment endpoints are permitted ONLY when the account has zero enrolled
 * MFA factors.
 */
export function evaluateUnverifiedSessionAuthAccess(input: {
  path: string | null | undefined;
  twoFactorEnabled: boolean;
  hasPasskey: boolean;
  hasGoogleAccount: boolean;
}): UnverifiedAuthEndpointDecision {
  const normalizedPath = normalizeAuthPath(input.path);
  if (MFA_PENDING_ALLOWED_AUTH_PATHS.has(normalizedPath)) {
    return { allowed: true };
  }

  const hasEnrolledFactor = hasEnrolledAdminMfaFactor({
    twoFactorEnabled: input.twoFactorEnabled,
    hasPasskey: input.hasPasskey,
    hasGoogleAccount: input.hasGoogleAccount,
  });

  if (FIRST_TIME_MFA_ENROLLMENT_AUTH_PATHS.has(normalizedPath)) {
    if (!hasEnrolledFactor) {
      return { allowed: true };
    }
    return { allowed: false, reason: "factor_already_enrolled" };
  }

  return { allowed: false, reason: "mfa_required" };
}
