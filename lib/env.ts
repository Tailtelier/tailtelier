import { z } from "zod";

// Single source of truth for environment variables. All env access in the app
// should go through the exported `env` object rather than reading `process.env`
// directly, so validation and types live in one place.
//
// Validation policy: every user-facing var is OPTIONAL — the app intentionally
// degrades gracefully (e.g. checkout returns a friendly error and webhook
// auto-config is skipped when Stripe is not configured). What we DO enforce is
// the *format* of a value when one is provided, so a malformed key fails fast
// at startup instead of producing a confusing error deep in a request. A var
// is considered "configured" simply when it is set.

// Treat empty strings as unset so a blank `FOO=` doesn't trip format checks.
const emptyToUndefined = (v: unknown) =>
  typeof v === "string" && v.trim() === "" ? undefined : v;

// Consumer mailbox providers. Resend can only send from a domain you own and
// have verified (https://resend.com/domains), so a "from" address on one of
// these is rejected at send time ("the gmail.com domain is not verified") and
// every transactional email silently fails in production. We reject them at
// startup instead, where the misconfiguration is obvious and fixable.
const UNVERIFIABLE_EMAIL_DOMAINS = new Set([
  "gmail.com",
  "googlemail.com",
  "yahoo.com",
  "yahoo.co.uk",
  "ymail.com",
  "hotmail.com",
  "hotmail.co.uk",
  "outlook.com",
  "live.com",
  "msn.com",
  "icloud.com",
  "me.com",
  "mac.com",
  "aol.com",
  "gmx.com",
  "proton.me",
  "protonmail.com",
]);

// Extract the bare address from an EMAIL_FROM value, which may be a plain
// "user@domain" or the display-name form "Name <user@domain>". Returns the
// lowercased address when it is well-formed, or null otherwise.
const extractEmailAddress = (value: string): string | null => {
  const angle = value.match(/<([^>]+)>/);
  const address = (angle ? angle[1] : value).trim().toLowerCase();
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address) ? address : null;
};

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
  // Resend API key for transactional email. Leave unset to run without email
  // (sends are skipped and logged — see lib/email.ts).
  RESEND_API_KEY: z.preprocess(
    emptyToUndefined,
    z
      .string()
      .refine(
        (v) => v.startsWith("re_"),
        "RESEND_API_KEY must start with 're_'"
      )
      .optional()
  ),
  // The verified "from" address transactional email is sent as, e.g.
  // "Tailtelier <orders@tailtelier.com>". Required for sending; when unset,
  // email is skipped just like a missing API key. When set, it must be a valid
  // address (optionally with a display name) on a domain that can be verified
  // in Resend — a consumer mailbox like gmail.com can never be, so we reject it
  // rather than let every send fail at delivery time.
  EMAIL_FROM: z.preprocess(
    emptyToUndefined,
    z
      .string()
      .superRefine((value, ctx) => {
        const address = extractEmailAddress(value);
        if (!address) {
          ctx.addIssue({
            code: "custom",
            message:
              'EMAIL_FROM must be an email address, optionally with a display name (e.g. "Tailtelier <orders@tailtelier.com>")',
          });
          return;
        }
        const domain = address.slice(address.lastIndexOf("@") + 1);
        if (UNVERIFIABLE_EMAIL_DOMAINS.has(domain)) {
          ctx.addIssue({
            code: "custom",
            message: `EMAIL_FROM domain "${domain}" can't be verified in Resend — send from a domain you own and have verified at https://resend.com/domains`,
          });
        }
      })
      .optional()
  ),
  // Password that gates the studio admin portal (/admin). Also used as the key
  // that signs the admin session cookie (see lib/admin/auth.ts). Optional like
  // every other service: when unset, the admin portal is disabled entirely
  // (middleware 404s the routes). A short value is rejected so the cookie
  // signing key isn't trivially weak.
  ADMIN_PASSWORD: z.preprocess(
    emptyToUndefined,
    z
      .string()
      .min(8, "ADMIN_PASSWORD must be at least 8 characters")
      .optional()
  ),
  // Read/write token for Vercel Blob, used to store the customer's uploaded pet
  // photo (see lib/storage.ts). Auto-injected by Vercel when a Blob store is
  // connected. Optional like every other service: when unset, photo upload is
  // disabled and the app falls back to recording only the file name.
  BLOB_READ_WRITE_TOKEN: z.preprocess(
    emptyToUndefined,
    z
      .string()
      .refine(
        (v) => v.startsWith("vercel_blob_rw_"),
        "BLOB_READ_WRITE_TOKEN must start with 'vercel_blob_rw_'"
      )
      .optional()
  ),
});

// The validation schema, exported so it can be exercised directly in tests
// without relying on the module's import-time `process.env` read.
export const envSchema = schema;

export type Env = z.infer<typeof schema>;

// Validate a raw env source against the schema. Returns the parsed (typed) env
// on success and throws a single, aggregated error listing every issue on
// failure. Pure — it reads only the object passed in — so tests can craft
// inputs and assert on the messages.
export function parseEnv(source: Record<string, string | undefined>): Env {
  const parsed = schema.safeParse({
    STRIPE_SECRET_KEY: source.STRIPE_SECRET_KEY,
    STRIPE_WEBHOOK_SECRET: source.STRIPE_WEBHOOK_SECRET,
    NEXT_PUBLIC_SITE_URL: source.NEXT_PUBLIC_SITE_URL,
    DATABASE_URL: source.DATABASE_URL,
    RESEND_API_KEY: source.RESEND_API_KEY,
    EMAIL_FROM: source.EMAIL_FROM,
    ADMIN_PASSWORD: source.ADMIN_PASSWORD,
    BLOB_READ_WRITE_TOKEN: source.BLOB_READ_WRITE_TOKEN,
  });

  if (!parsed.success) {
    const issues = parsed.error.issues
      .map((i) => `  - ${i.path.join(".") || "(root)"}: ${i.message}`)
      .join("\n");
    throw new Error(`Invalid environment variables:\n${issues}`);
  }

  return parsed.data;
}

// Reference each var explicitly (rather than passing `process.env` wholesale)
// so Next.js can statically inline `NEXT_PUBLIC_*` vars into client bundles.
export const env = parseEnv({
  STRIPE_SECRET_KEY: process.env.STRIPE_SECRET_KEY,
  STRIPE_WEBHOOK_SECRET: process.env.STRIPE_WEBHOOK_SECRET,
  NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL,
  DATABASE_URL: process.env.DATABASE_URL,
  RESEND_API_KEY: process.env.RESEND_API_KEY,
  EMAIL_FROM: process.env.EMAIL_FROM,
  ADMIN_PASSWORD: process.env.ADMIN_PASSWORD,
  BLOB_READ_WRITE_TOKEN: process.env.BLOB_READ_WRITE_TOKEN,
});
