import { env } from "@/lib/env";

// Central SEO configuration. The canonical production origin is resolved from
// NEXT_PUBLIC_SITE_URL (the single source of truth for the public URL — see
// lib/env.ts) and falls back to the known production domain so metadata,
// sitemaps, and structured data still emit absolute URLs when the var is unset
// (e.g. local builds). Trailing slashes are stripped so we can safely append
// paths.
export const SITE_URL = (
  env.NEXT_PUBLIC_SITE_URL ?? "https://tailtelier.com"
).replace(/\/$/, "");

export const SITE_NAME = "Tailtelier";

export const SITE_DESCRIPTION =
  "Tailtelier transforms your pet's photo into handcrafted memorial jewelry and keepsakes engraved in solid metal. Carry them with you, every day.";

// Default Open Graph / Twitter share image. `icon.png` lives at the app root
// and is served from the site root; metadataBase (set in app/layout.tsx)
// resolves this relative path to an absolute URL for crawlers.
export const OG_IMAGE = "/icon.png";

// Build an absolute URL for the given path against the canonical origin.
export function absoluteUrl(path = "/"): string {
  return `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;
}
