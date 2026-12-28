// Vercel Blob public store URLs live on a single store-ID subdomain under
// `public.blob.vercel-storage.com` (RFC 1123 DNS label: lowercase
// alphanumeric, internal hyphens allowed, no leading/trailing hyphens).
// `URL#hostname` normalizes ASCII uppercase to lowercase before we test it.
const BLOB_HOST_PATTERN =
  /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.public\.blob\.vercel-storage\.com$/;

// Guard a stored/client-supplied URL before it is rendered as an `href` or
// `src`. Returns the URL only when it parses and uses the http(s) scheme;
// otherwise null. This blocks `javascript:`, `data:`, `vbscript:` and other
// dangerous schemes from reaching the DOM as a clickable link or image source.
//
// Inputs are validated at the edge (e.g. trackingUrlSchema), but rows persisted
// before those rules tightened may still hold an unsafe value — so the render
// path defends itself too.
export function safeHttpUrl(value: string | null | undefined): string | null {
  if (!value) return null;
  let parsed: URL;
  try {
    parsed = new URL(value);
  } catch {
    return null;
  }
  return parsed.protocol === "http:" || parsed.protocol === "https:"
    ? value
    : null;
}

// Return true only when `value` is a valid HTTPS Vercel Blob object URL
// (`https://<store-id>.public.blob.vercel-storage.com/<path>`). Rejects
// non-HTTPS schemes, embedded credentials, non-default ports, arbitrary or
// spoofed hostnames, and bare root URLs without an object path.
export function isBlobPhotoUrl(value: string): boolean {
  if (!value) return false;
  let parsed: URL;
  try {
    parsed = new URL(value);
  } catch {
    return false;
  }
  return (
    parsed.protocol === "https:" &&
    parsed.username === "" &&
    parsed.password === "" &&
    parsed.port === "" &&
    BLOB_HOST_PATTERN.test(parsed.hostname) &&
    parsed.pathname.length > 1
  );
}

// Guard a stored/client-supplied photo URL before it is persisted or rendered
// as an `href` or `src`. Returns the URL only when it passes `isBlobPhotoUrl`;
// otherwise null.
export function safeBlobPhotoUrl(
  value: string | null | undefined
): string | null {
  if (!value) return null;
  return isBlobPhotoUrl(value) ? value : null;
}
