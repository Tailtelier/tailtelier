import type { SharedEnv } from "../env";

type GuardEnv = Pick<
  SharedEnv,
  "DATABASE_URL" | "VERCEL_ENV" | "PREVIEW_DATABASE_ENDPOINT_ID"
>;

/** The Neon compute endpoint id in a connection string, pooled or direct. */
export function neonEndpointId(databaseUrl: string): string | null {
  try {
    const label = new URL(databaseUrl).hostname.split(".")[0] ?? "";
    return label.startsWith("ep-") ? label.replace(/-pooler$/, "") : null;
  } catch {
    return null;
  }
}

/**
 * Whether a Preview deployment is connected to its own Neon branch.
 *
 * The Neon–Vercel integration injects a per-branch DATABASE_URL into each
 * Preview. If that ever fails, a project-level DATABASE_URL (possibly
 * Production's) would silently take over, so the expected endpoint id is stored
 * separately and compared here.
 *
 * - "ok"         — not a Preview, no database configured, or endpoints match.
 * - "unverified" — a Preview whose expected endpoint hasn't been set yet.
 * - "mismatch"   — connected to some other database.
 */
export function checkPreviewDatabase(
  env: GuardEnv
): "ok" | "unverified" | "mismatch" {
  const expected = env.PREVIEW_DATABASE_ENDPOINT_ID;
  if (env.VERCEL_ENV !== "preview" && !expected) return "ok";
  if (!env.DATABASE_URL) return "ok";
  if (!expected) return "unverified";
  return neonEndpointId(env.DATABASE_URL) === expected ? "ok" : "mismatch";
}
