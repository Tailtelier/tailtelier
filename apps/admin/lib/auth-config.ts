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
 * - Attributes are `HttpOnly; Secure; SameSite=Strict; Path=/` with NO `Domain`
 *   (RFC 6265bis requirements for `__Host-` cookies).
 * - Ephemeral OAuth state cookies (`state` / `oauth_state`) keep `SameSite=Lax`
 *   so top-level redirects returning from Google OAuth carry the state cookie.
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
      sameSite: "strict",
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
} as const;

/**
 * Map a Better Auth endpoint context to the authentication method that created
 * the session, used by the server-side MFA gate.
 */
export function deriveAuthMethodFromContext(
  context: { path?: string; params?: Record<string, string | undefined> } | null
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
  return undefined;
}
