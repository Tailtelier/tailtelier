// Precedence order for extracting the caller's IP address behind Vercel's edge
// proxy. Shared between Better Auth (`lib/auth.ts`) and admin audit logging
// (`lib/trpc/init.ts`) so session records and audit entries agree on the
// caller's IP address.
//
// `x-vercel-forwarded-for` is set directly by Vercel's edge network and cannot
// be spoofed by clients in production, so it takes precedence over generic
// proxy headers.
export const ADMIN_IP_ADDRESS_HEADERS = [
  "x-vercel-forwarded-for",
  "x-real-ip",
  "x-forwarded-for",
] as const;

// IPv6 addresses with zone IDs are at most ~45 chars; cap generously so
// malformed or attacker-supplied headers cannot bloat the audit log column.
const MAX_IP_LENGTH = 64;

// Single-token check: no whitespace or Unicode control characters.
const VALID_IP_TOKEN_RE = /^[^\p{Cc}\s]+$/u;

/**
 * Extract the caller's client IP address from incoming request headers using
 * `ADMIN_IP_ADDRESS_HEADERS` precedence. Handles comma-separated header chains
 * (e.g. `x-forwarded-for: client, proxy1`) by taking the left-most non-empty
 * valid token. Returns `null` when no usable header is present.
 */
export function extractClientIp(headers: Headers): string | null {
  for (const name of ADMIN_IP_ADDRESS_HEADERS) {
    const raw = headers.get(name);
    if (!raw) continue;
    const candidate = raw
      .split(",")
      .map((part) => part.trim())
      .find((part) => part.length > 0 && VALID_IP_TOKEN_RE.test(part));
    if (candidate) {
      return candidate.slice(0, MAX_IP_LENGTH);
    }
  }
  return null;
}
