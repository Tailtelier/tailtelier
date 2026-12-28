import { z } from "zod";

// Shared environment variable validators used by both the storefront and admin
// apps (and by the shared DB, email, and storage modules). Each app extends
// `sharedEnvFields` with only its own app-specific secrets (e.g. storefront
// adds STRIPE_WEBHOOK_SECRET; admin adds BETTER_AUTH_SECRET and
// ADMIN_ALLOWED_EMAILS) so neither runtime depends on or expects the other's
// secrets.
//
// Validation policy: every user-facing var is OPTIONAL so apps degrade
// gracefully when external services aren't configured, while malformed values
// fail fast at startup.

// Treat empty strings as unset so a blank `FOO=` doesn't trip format checks.
export const emptyToUndefined = (v: unknown) =>
  typeof v === "string" && v.trim() === "" ? undefined : v;

export const sharedEnvFields = {
  STRIPE_SECRET_KEY: z.preprocess(
    emptyToUndefined,
    z
      .string()
      .refine(
        (v) => v.startsWith("sk_") || v.startsWith("rk_"),
        "STRIPE_SECRET_KEY must start with 'sk_' or 'rk_'"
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
  EMAIL_FROM: z.preprocess(emptyToUndefined, z.string().optional()),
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
  // Vercel's deployment environment ("production" | "preview" | "development").
  VERCEL_ENV: z.preprocess(emptyToUndefined, z.string().optional()),
  // Neon compute endpoint id (e.g. "ep-long-math-a6kp26wo") this Preview must be
  // connected to. Set per Git branch by scripts/preview-webhooks.mjs; never set
  // in Production. See db/preview-guard.ts.
  PREVIEW_DATABASE_ENDPOINT_ID: z.preprocess(
    emptyToUndefined,
    z.string().optional()
  ),
};

export const sharedEnvSchema = z.object(sharedEnvFields);
export type SharedEnv = z.infer<typeof sharedEnvSchema>;

export function parseEnvWithSchema<T extends z.ZodRawShape>(
  schema: z.ZodObject<T>,
  source: Record<string, string | undefined>
): z.infer<z.ZodObject<T>> {
  const input: Record<string, string | undefined> = {};
  for (const key of Object.keys(schema.shape)) {
    input[key] = source[key];
  }

  const parsed = schema.safeParse(input);
  if (!parsed.success) {
    const issues = parsed.error.issues
      .map((i) => `  - ${i.path.join(".") || "(root)"}: ${i.message}`)
      .join("\n");
    throw new Error(`Invalid environment variables:\n${issues}`);
  }

  return parsed.data;
}

export function parseSharedEnv(
  source: Record<string, string | undefined>
): SharedEnv {
  return parseEnvWithSchema(sharedEnvSchema, source);
}

// Reference each var explicitly so Next.js can statically inline `NEXT_PUBLIC_*`
// vars into client bundles.
export const sharedEnv = parseSharedEnv({
  STRIPE_SECRET_KEY: process.env.STRIPE_SECRET_KEY,
  NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL,
  DATABASE_URL: process.env.DATABASE_URL,
  RESEND_API_KEY: process.env.RESEND_API_KEY,
  EMAIL_FROM: process.env.EMAIL_FROM,
  BLOB_READ_WRITE_TOKEN: process.env.BLOB_READ_WRITE_TOKEN,
  VERCEL_ENV: process.env.VERCEL_ENV,
  PREVIEW_DATABASE_ENDPOINT_ID: process.env.PREVIEW_DATABASE_ENDPOINT_ID,
});
