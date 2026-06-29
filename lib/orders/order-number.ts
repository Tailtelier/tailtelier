// The customer-facing order reference.
//
// Orders are keyed internally by a UUID primary key (see lib/db/schema.ts), but
// a UUID is 36 characters — too long to read off a confirmation email, say over
// the phone, or type into the "find my order" form. This module mints a short,
// human-friendly reference instead, e.g. `TT-7K3P9-QX4LM`.
//
// IMPORTANT: the order page has no login — the reference a customer types in is
// the *only* thing guarding their order (name, address, uploaded photos). So
// the reference doubles as an unguessable capability token, exactly like the
// UUID did. That's why the body carries real entropy (~50 bits) rather than a
// short sequential counter: a counter would be trivially enumerable, exposing
// strangers' orders. It's still far shorter and friendlier than the UUID.

// Crockford base32 minus the characters that read ambiguously when written or
// typed by hand (I, L, O, U). Each character contributes 5 bits.
const ALPHABET = "0123456789ABCDEFGHJKMNPQRSTVWXYZ"; // 32 symbols
const PREFIX = "TT";
// Number of random symbols in the body. 32^10 ≈ 1.1e15 ≈ 2^50 — large enough
// that the reference can't be guessed or enumerated as the sole access key.
const BODY_LEN = 10;
// Display grouping: split the body into fives, hyphen-separated, for readability.
const GROUP = 5;

// Map characters people commonly mistype to their canonical alphabet member, so
// a hand-entered reference still resolves. The excluded letters collapse onto
// the digits/letters they resemble (O→0, I/L→1).
const CONFUSABLES: Record<string, string> = { O: "0", I: "1", L: "1" };

// Render the random body in the canonical, hyphen-grouped display form.
function group(body: string): string {
  const parts: string[] = [];
  for (let i = 0; i < body.length; i += GROUP) {
    parts.push(body.slice(i, i + GROUP));
  }
  return `${PREFIX}-${parts.join("-")}`;
}

// Mint a fresh order reference, e.g. "TT-7K3P9-QX4LM". Uses the Web Crypto API
// (a global in modern Node and the browser) so this module stays free of
// node-only imports and can be shared with the client lookup form. 256 is a
// multiple of 32, so taking each random byte modulo the alphabet length is
// bias-free.
export function generateOrderNumber(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(BODY_LEN));
  let body = "";
  for (let i = 0; i < BODY_LEN; i++) {
    body += ALPHABET[bytes[i] % ALPHABET.length];
  }
  return group(body);
}

// Parse arbitrary user input into the canonical order reference, or null if it
// isn't one. Forgiving about how it's typed: accepts lower case, missing or
// extra hyphens/spaces, a pasted order URL (".../orders/TT-7K3P9-QX4LM"), and
// the common look-alike characters (O/I/L). The result matches exactly what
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
  return group(body);
}

// Whether the input looks like an order reference (in any accepted form).
export function isOrderNumber(input: string): boolean {
  return normalizeOrderNumber(input) !== null;
}
