// Shared non-indexing and non-caching response headers for the studio admin
// portal. Applied in middleware and API route handlers as defense-in-depth
// alongside `apps/admin/next.config.mjs`.

export const ADMIN_NOINDEX_HEADER = "noindex, nofollow, noarchive";
export const ADMIN_NO_STORE_HEADER = "private, no-store";

export const ADMIN_RESPONSE_HEADERS = {
  "X-Robots-Tag": ADMIN_NOINDEX_HEADER,
  "Cache-Control": ADMIN_NO_STORE_HEADER,
} as const;

/**
 * Stamps `X-Robots-Tag` and `Cache-Control` onto a `Response` or
 * `NextResponse` in place so streaming bodies, status codes, and cookies are
 * preserved untouched.
 */
export function applyAdminResponseHeaders<T extends Response>(response: T): T {
  response.headers.set("X-Robots-Tag", ADMIN_NOINDEX_HEADER);
  response.headers.set("Cache-Control", ADMIN_NO_STORE_HEADER);
  return response;
}
