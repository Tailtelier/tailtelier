import { ADMIN_API_CSP } from "@/lib/csp";

// Shared non-indexing, non-caching, and CSP response headers for the studio
// admin portal. Applied in middleware and API route handlers as defense-in-depth
// alongside `apps/admin/next.config.mjs`.

export const ADMIN_NOINDEX_HEADER = "noindex, nofollow, noarchive";
export const ADMIN_NO_STORE_HEADER = "private, no-store";

export const ADMIN_RESPONSE_HEADERS = {
  "X-Robots-Tag": ADMIN_NOINDEX_HEADER,
  "Cache-Control": ADMIN_NO_STORE_HEADER,
  "Content-Security-Policy": ADMIN_API_CSP,
} as const;

/**
 * Stamps `X-Robots-Tag`, `Cache-Control`, and `Content-Security-Policy` onto a
 * `Response` or `NextResponse` in place so streaming bodies, status codes, and
 * cookies are preserved untouched. Pass `options.csp` from middleware for
 * per-request nonce policies; API handlers omit it to apply `ADMIN_API_CSP`.
 */
export function applyAdminResponseHeaders<T extends Response>(
  response: T,
  options?: { csp?: string }
): T {
  response.headers.set("X-Robots-Tag", ADMIN_NOINDEX_HEADER);
  response.headers.set("Cache-Control", ADMIN_NO_STORE_HEADER);
  response.headers.set(
    "Content-Security-Policy",
    options?.csp ?? ADMIN_API_CSP
  );
  return response;
}
