const DEFAULT_RETURN_TO = "/orders";
const PLACEHOLDER_ORIGIN = "http://placeholder.invalid";

// Only ever redirect back to a safe internal path on this origin so a crafted
// `from` cannot turn login into an open redirect or a login loop.
export function safeReturnTo(from: FormDataEntryValue | null): string {
  if (typeof from !== "string") return DEFAULT_RETURN_TO;

  // Reject backslashes and ASCII control characters (tabs/CR/LF) that browsers
  // normalize or strip before resolving URLs (e.g. `/\evil.com` -> `https://evil.com/`).
  if (
    !from.startsWith("/") ||
    from.startsWith("//") ||
    from.includes("\\") ||
    /[\u0000-\u001f\u007f]/.test(from)
  ) {
    return DEFAULT_RETURN_TO;
  }

  let parsed: URL;
  try {
    parsed = new URL(from, PLACEHOLDER_ORIGIN);
  } catch {
    return DEFAULT_RETURN_TO;
  }

  if (
    parsed.origin !== PLACEHOLDER_ORIGIN ||
    !parsed.pathname.startsWith("/") ||
    parsed.pathname.startsWith("//") ||
    parsed.pathname === "/login" ||
    parsed.pathname.startsWith("/login/")
  ) {
    return DEFAULT_RETURN_TO;
  }

  return `${parsed.pathname}${parsed.search}${parsed.hash}`;
}
