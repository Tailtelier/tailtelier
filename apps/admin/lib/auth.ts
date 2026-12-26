// Studio admin authentication: a single shared password (env.ADMIN_PASSWORD)
// gates the portal, and a successful login sets a signed, expiring cookie.
//
// The cookie value is `${expiresAt}.${signature}` where the signature is an
// HMAC-SHA256 of the expiry string keyed by ADMIN_PASSWORD. There is no server
// session store — possession of a validly signed, unexpired cookie *is* the
// session. This is deliberately minimal (one studio, one password); it is not a
// multi-user identity system.
//
// Everything here uses only Web Crypto and standard globals so it runs
// unchanged in the edge middleware and in Node route handlers / tRPC.

export const ADMIN_COOKIE = "admin_session";

// Eight hours: long enough for a working session, short enough that a leaked
// cookie expires on its own.
export const ADMIN_SESSION_TTL_MS = 8 * 60 * 60 * 1000;

const encoder = new TextEncoder();

function base64url(bytes: ArrayBuffer): string {
  const b = new Uint8Array(bytes);
  let str = "";
  for (let i = 0; i < b.length; i++) str += String.fromCharCode(b[i]);
  return btoa(str).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

async function hmac(message: string, key: string): Promise<string> {
  const cryptoKey = await crypto.subtle.importKey(
    "raw",
    encoder.encode(key),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", cryptoKey, encoder.encode(message));
  return base64url(sig);
}

// Length-stable string comparison. Both arguments are signatures of identical
// length, so this avoids the early-exit timing leak of `===`.
function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let mismatch = 0;
  for (let i = 0; i < a.length; i++) mismatch |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return mismatch === 0;
}

// Mint a session cookie value valid for `ADMIN_SESSION_TTL_MS` from `now`.
// `now` is passed in (rather than read here) so callers control the clock.
export async function createAdminSession(
  password: string,
  now: number
): Promise<string> {
  const expiresAt = now + ADMIN_SESSION_TTL_MS;
  const signature = await hmac(String(expiresAt), password);
  return `${expiresAt}.${signature}`;
}

// Validate a cookie value against the password and current time. Returns true
// only when the signature matches and the session has not expired.
export async function verifyAdminSession(
  token: string | undefined,
  password: string,
  now: number
): Promise<boolean> {
  if (!token) return false;
  const dot = token.indexOf(".");
  if (dot <= 0) return false;
  const expiresAt = token.slice(0, dot);
  const signature = token.slice(dot + 1);
  const expiry = Number(expiresAt);
  if (!Number.isFinite(expiry) || expiry <= now) return false;
  const expected = await hmac(expiresAt, password);
  return timingSafeEqual(signature, expected);
}

// Parse a single named cookie out of an HTTP `Cookie` header. Returns
// `undefined` when the header or cookie is absent, or when percent-decoding
// fails (malformed `%XX` sequences).
export function readCookie(
  header: string | null,
  name: string
): string | undefined {
  if (!header) return undefined;
  for (const part of header.split(";")) {
    const eq = part.indexOf("=");
    if (eq === -1) continue;
    if (part.slice(0, eq).trim() === name) {
      const raw = part.slice(eq + 1).trim();
      try {
        return decodeURIComponent(raw);
      } catch {
        return undefined;
      }
    }
  }
  return undefined;
}
