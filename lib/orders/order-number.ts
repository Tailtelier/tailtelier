// The customer-facing order reference.
//
// Orders are keyed internally by a UUID primary key (see lib/db/schema.ts), but
// a UUID is 36 characters — too long to read off a confirmation email, say over
// the phone, or type into the "find my order" form. This module mints a short,
// human-friendly reference instead, e.g. `TT-7K3P9QM`.
//
// The reference is NOT a secret on its own: viewing an order requires the
// reference *and* the email it was placed with (see lib/orders/access.ts and the
// order lookup flow). The email is the real guard, so the reference only needs
// enough entropy to make collisions and casual probing impractical — a single
// 32-bit value (≈4.3 billion possibilities), encoded as 7 friendly characters.

// Crockford base32 minus the characters that read ambiguously when written or
// typed by hand (I, L, O, U). Each character encodes 5 bits.
const ALPHABET = "0123456789ABCDEFGHJKMNPQRSTVWXYZ"; // 32 symbols
const PREFIX = "TT";
// Body length in symbols. 32^7 = 2^35 ≥ 2^32, so 7 characters comfortably hold a
// full 32-bit value; that's the entropy of the reference (the email carries the
// rest of the security).
const BODY_LEN = 7;

// Map characters people commonly mistype to their canonical alphabet member, so
// a hand-entered reference still resolves. The excluded letters collapse onto
// the digits/letters they resemble (O→0, I/L→1).
const CONFUSABLES: Record<string, string> = { O: "0", I: "1", L: "1" };

// Render a 7-symbol body in the canonical display form, e.g. "TT-7K3P9QM".
function format(body: string): string {
  return `${PREFIX}-${body}`;
}

// Mint a fresh order reference, e.g. "TT-7K3P9QM". Draws a single random 32-bit
// integer and encodes it big-endian in base32. Uses the Web Crypto API (a
// global in modern Node and the browser) so this module stays free of node-only
// imports and can be shared with the client lookup form.
export function generateOrderNumber(): string {
  let n = crypto.getRandomValues(new Uint32Array(1))[0]; // 0 .. 2^32 - 1
  let body = "";
  for (let i = 0; i < BODY_LEN; i++) {
    body = ALPHABET[n % 32] + body;
    n = Math.floor(n / 32);
  }
  return format(body);
}

// Parse arbitrary user input into the canonical order reference, or null if it
// isn't one. Forgiving about how it's typed: accepts lower case, missing or
// extra hyphens/spaces, a pasted order URL (".../orders/TT-7K3P9QM"), and the
// common look-alike characters (O/I/L). The result matches exactly what
// `generateOrderNumber` produces and what we store, so it can be used directly
// in a lookup.
export function normalizeOrderNumber(input: string): string | null {
  // Pull the last path segment so a pasted URL/path resolves to the ref. Split
  // only on URL separators (not whitespace) so interior spaces in a hand-typed
  // reference survive — they're stripped with the other separators next.
  const last = input.trim().split(/[/?#]/).filter(Boolean).pop() ?? "";
  const cleaned = last
    .toUpperCase()
    .replace(/[^0-9A-Z]/g, "")
    .replace(/[OIL]/g, (c) => CONFUSABLES[c]);
  if (!cleaned.startsWith(PREFIX)) return null;
  const body = cleaned.slice(PREFIX.length);
  if (body.length !== BODY_LEN) return null;
  for (const ch of body) {
    if (!ALPHABET.includes(ch)) return null;
  }
  return format(body);
}

// Whether the input looks like an order reference (in any accepted form).
export function isOrderNumber(input: string): boolean {
  return normalizeOrderNumber(input) !== null;
}
