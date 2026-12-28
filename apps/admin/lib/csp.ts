// Content-Security-Policy and HSTS helpers for the standalone studio admin
// portal (`admin.tailtelier.com`). Edge-safe (Web Crypto only) so it can be
// invoked directly from `apps/admin/middleware.ts`.

export const ADMIN_NONCE_HEADER = "x-nonce";

export const ADMIN_HSTS_HEADER = "max-age=63072000; includeSubDomains";

// Strict fallback CSP for non-HTML routes excluded from middleware (API routes
// and `/robots.txt`), applied in both `apps/admin/next.config.mjs` and API
// route handlers via `applyAdminResponseHeaders`.
export const ADMIN_API_CSP =
  "default-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'";

/**
 * Generates a 128-bit cryptographically random base64 CSP nonce using Web
 * Crypto (works in both Vercel Edge middleware and Node.js runtimes).
 */
export function generateCspNonce(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  let binary = "";
  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }
  return btoa(binary);
}

/**
 * Builds the per-request Content-Security-Policy for `apps/admin` HTML
 * responses:
 * - `script-src`: nonce + `'strict-dynamic'` so Next.js 15 hydration and
 *   chunk-loading scripts run while injected scripts are blocked (`'unsafe-eval'`
 *   is permitted only in local development for Fast Refresh).
 * - `style-src` / `style-src-attr`: Emotion SSR & client `<style>` tags carry
 *   the request nonce via `EmotionRegistry`; `style-src-attr 'unsafe-inline'`
 *   allows React `style={{ ... }}` attributes on existing UI elements without
 *   allowing arbitrary `<style>` blocks.
 * - `img-src`: allows same-origin icons, `blob:` preview URLs for file uploads,
 *   Vercel Blob customer/studio photos, and carrier favicons (`google.com` ->
 *   `*.gstatic.com`). Intentionally omits `data:` (TOTP QR codes render inline
 *   SVG via `QrCodeSvg`).
 * - `connect-src`: allows same-origin APIs and direct browser uploads to Vercel
 *   Blob (`@vercel/blob/client`).
 */
export function buildAdminCsp(
  nonce: string,
  options?: { isDev?: boolean }
): string {
  const isDev = options?.isDev ?? false;
  const scriptSrc = [
    "'self'",
    `'nonce-${nonce}'`,
    "'strict-dynamic'",
    ...(isDev ? ["'unsafe-eval'"] : []),
  ].join(" ");

  const directives = [
    "default-src 'self'",
    `script-src ${scriptSrc}`,
    `style-src 'self' 'nonce-${nonce}'`,
    "style-src-attr 'unsafe-inline'",
    "img-src 'self' blob: https://*.public.blob.vercel-storage.com https://www.google.com https://*.gstatic.com",
    "font-src 'self'",
    "connect-src 'self' https://vercel.com/api/blob https://vercel.com/api/blob/ https://*.blob.vercel-storage.com",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-src 'none'",
    "frame-ancestors 'none'",
    ...(isDev ? [] : ["upgrade-insecure-requests"]),
  ];

  return directives.join("; ");
}
