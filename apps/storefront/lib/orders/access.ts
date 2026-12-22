// Customer-facing order access.
//
// The order page (/orders/[ref]) has no account login. Access is granted by
// proving knowledge of two things: the short order reference and the email the
// order was placed with (see the order lookup flow). On a successful match we
// issue a signed, expiring cookie that authorizes viewing that one order, so the
// customer doesn't have to re-enter their email on every visit or poll.
//
// The cookie value is `${orderId}.${expiresAt}.${signature}`, where the
// signature is an HMAC-SHA256 of `${orderId}.${expiresAt}` keyed by a server
// secret. There is no session store — possession of a validly signed, unexpired
// cookie naming this order *is* the proof. Mirrors lib/admin/auth.ts.
//
// Everything here uses only Web Crypto and standard globals so it runs unchanged
// in Node route handlers, Server Actions, and (if ever needed) edge middleware.

import { env } from "@/lib/env";

export const ORDER_COOKIE = "order_access";

// 30 days: orders live through a multi-step lifecycle (pending → shipped → …),
// so the customer returns over time; short enough that a leaked cookie lapses.
export const ORDER_ACCESS_TTL_MS = 30 * 24 * 60 * 60 * 1000;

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

// Length-stable comparison, avoiding the early-exit timing leak of `===`.
function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let mismatch = 0;
  for (let i = 0; i < a.length; i++) mismatch |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return mismatch === 0;
}

// The key the access cookie is signed with. Orders only exist when a database is
// configured, so DATABASE_URL is always present on any path that mints or checks
// an access cookie; it's high-entropy and secret, so it doubles as the signing
// key without introducing another required env var. Returns null when unset, so
// callers can treat "no secret" as "deny" rather than crash.
export function orderAccessSecret(): string | null {
  return env.DATABASE_URL ?? null;
}

// Mint an access cookie value for `orderId`, valid for ORDER_ACCESS_TTL_MS from
// `now`. `now` is passed in (rather than read here) so callers control the clock.
export async function createOrderAccess(
  orderId: string,
  secret: string,
  now: number
): Promise<string> {
  const expiresAt = now + ORDER_ACCESS_TTL_MS;
  const signature = await hmac(`${orderId}.${expiresAt}`, secret);
  return `${orderId}.${expiresAt}.${signature}`;
}

// Validate a cookie value: it must be a well-formed, unexpired token whose
// signature matches AND whose order id is exactly `orderId`. The order-id check
// is what scopes a cookie to a single order — a valid cookie for order A never
// authorizes order B. Returns true only when all of that holds.
export async function verifyOrderAccess(
  token: string | undefined,
  orderId: string,
  secret: string,
  now: number
): Promise<boolean> {
  if (!token) return false;
  // orderId is a UUID (no dots) and the signature is base64url (no dots), so the
  // value splits cleanly into exactly three parts on ".".
  const parts = token.split(".");
  if (parts.length !== 3) return false;
  const [tokenOrderId, expiresAt, signature] = parts;
  if (tokenOrderId !== orderId) return false;
  const expiry = Number(expiresAt);
  if (!Number.isFinite(expiry) || expiry <= now) return false;
  const expected = await hmac(`${tokenOrderId}.${expiresAt}`, secret);
  return timingSafeEqual(signature, expected);
}
