// Guard a stored/client-supplied URL before it is rendered as an `href` or
// `src`. Returns the URL only when it parses and uses the http(s) scheme;
// otherwise null. This blocks `javascript:`, `data:`, `vbscript:` and other
// dangerous schemes from reaching the DOM as a clickable link or image source.
//
// Inputs are validated at the edge (e.g. checkoutItemSchema.photoUrl,
// trackingUrlSchema), but rows persisted before those rules tightened may still
// hold an unsafe value — so the render path defends itself too.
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
