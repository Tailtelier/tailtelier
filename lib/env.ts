import { z } from "zod";

// Single source of truth for environment variables. All env access in the app
// should go through the exported `env` object and helpers below rather than
// reading `process.env` directly, so validation and types live in one place.
//
// Validation policy: every user-facing var is OPTIONAL — the app intentionally
// degrades gracefully (e.g. checkout returns a friendly error and webhook
// auto-config is skipped when Stripe is not configured). What we DO enforce is
// the *format* of a value when one is provided, so a malformed key fails fast
// at startup instead of producing a confusing error deep in a request.

// Placeholder shipped in `.env.example`; treated as "not configured".
const STRIPE_PLACEHOLDER_PREFIX = "sk_test_REPLACE";

// Treat empty strings as unset so a blank `FOO=` doesn't trip format checks.
const emptyToUndefined = (v: unknown) =>
  typeof v === "string" && v.trim() === "" ? undefined : v;

const schema = z.object({
  STRIPE_SECRET_KEY: z.preprocess(
    emptyToUndefined,
    z
      .string()
      .refine(
        (v) => v.startsWith("sk_"),
        "STRIPE_SECRET_KEY must start with 'sk_'"
      )
      .optional()
  ),
  STRIPE_WEBHOOK_SECRET: z.preprocess(
    emptyToUndefined,
    z
      .string()
      .refine(
        (v) => v.startsWith("whsec_"),
        "STRIPE_WEBHOOK_SECRET must start with 'whsec_'"
      )
      .optional()
  ),
  NEXT_PUBLIC_SITE_URL: z.preprocess(
    emptyToUndefined,
    z.url("NEXT_PUBLIC_SITE_URL must be a valid URL").optional()
  ),
  DATABASE_URL: z.preprocess(
    emptyToUndefined,
    z
      .string()
      .refine(
        (v) => v.startsWith("postgres://") || v.startsWith("postgresql://"),
        "DATABASE_URL must be a Postgres connection string (postgres:// or postgresql://)"
      )
      .optional()
  ),
});

// Reference each var explicitly (rather than passing `process.env` wholesale)
// so Next.js can statically inline `NEXT_PUBLIC_*` vars into client bundles.
const parsed = schema.safeParse({
  STRIPE_SECRET_KEY: process.env.STRIPE_SECRET_KEY,
  STRIPE_WEBHOOK_SECRET: process.env.STRIPE_WEBHOOK_SECRET,
  NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL,
  DATABASE_URL: process.env.DATABASE_URL,
});

if (!parsed.success) {
  const issues = parsed.error.issues
    .map((i) => `  - ${i.path.join(".") || "(root)"}: ${i.message}`)
    .join("\n");
  throw new Error(`Invalid environment variables:\n${issues}`);
}

export const env = parsed.data;

// True when a real Stripe key is present (i.e. set and not the placeholder).
// Replaces the ad-hoc `!secret || secret.startsWith("sk_test_REPLACE")` guard
// that was previously duplicated across routes and instrumentation.
export function isStripeConfigured(): boolean {
  const key = env.STRIPE_SECRET_KEY;
  return !!key && !key.startsWith(STRIPE_PLACEHOLDER_PREFIX);
}

// The validated Stripe secret key, or null when not configured.
export function getStripeSecretKey(): string | null {
  return isStripeConfigured() ? env.STRIPE_SECRET_KEY! : null;
}

// The validated Postgres connection string, or null when not configured.
export function getDatabaseUrl(): string | null {
  return env.DATABASE_URL ?? null;
}
