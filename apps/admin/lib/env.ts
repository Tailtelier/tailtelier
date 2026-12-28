import { z } from "zod";
import {
  emptyToUndefined,
  parseEnvWithSchema,
  sharedEnvFields,
} from "@tailtelier/shared/env";

const emailAddressSchema = z.email();

// Parse a comma-separated list of allowlisted admin emails into a normalized,
// lowercase, deduplicated array. Empty / unset returns `[]` (fail closed: no
// user is permitted to sign in until at least one email is allowlisted).
const allowedEmailsSchema = z.preprocess(
  (raw) => {
    if (typeof raw !== "string") return [];
    const items = raw
      .split(",")
      .map((part) => part.trim().toLowerCase())
      .filter((part) => part.length > 0);
    return Array.from(new Set(items));
  },
  z.array(z.string()).superRefine((emails, ctx) => {
    for (const email of emails) {
      if (!emailAddressSchema.safeParse(email).success) {
        ctx.addIssue({
          code: "custom",
          message: `ADMIN_ALLOWED_EMAILS contains an invalid email address: "${email}"`,
        });
      }
    }
  })
);

// Single source of truth for studio admin environment variables. Extends the
// shared service vars with Better Auth & admin allowlist config and
// deliberately excludes storefront-only credentials such as
// STRIPE_WEBHOOK_SECRET.
const schema = z
  .object({
    ...sharedEnvFields,
    // Secret key used by Better Auth to sign cookies and encrypt TOTP secrets,
    // backup codes, and OAuth tokens. Leave unset during builds/tests without
    // auth; the portal fails closed (404 / 503) when unset.
    BETTER_AUTH_SECRET: z.preprocess(
      emptyToUndefined,
      z
        .string()
        .min(32, "BETTER_AUTH_SECRET must be at least 32 characters")
        .optional()
    ),
    // Canonical public origin of the admin app (e.g. https://admin.tailtelier.com
    // in production, http://localhost:4322 in local dev). Leave unset on Vercel
    // preview deployments so Better Auth infers the origin from the request.
    BETTER_AUTH_URL: z.preprocess(
      emptyToUndefined,
      z.url("BETTER_AUTH_URL must be a valid URL").optional()
    ),
    // Comma-separated allowlist of studio email addresses permitted to sign in.
    ADMIN_ALLOWED_EMAILS: allowedEmailsSchema,
    // Optional Google OAuth credentials for studio sign-in alongside password +
    // TOTP / passkeys. Both must be set together when enabling Google OAuth.
    GOOGLE_CLIENT_ID: z.preprocess(emptyToUndefined, z.string().optional()),
    GOOGLE_CLIENT_SECRET: z.preprocess(emptyToUndefined, z.string().optional()),
    // Runtime environment captured here so downstream modules never touch
    // `process.env` directly.
    NODE_ENV: z.preprocess(emptyToUndefined, z.string().optional()),
  })
  .superRefine((data, ctx) => {
    const hasGoogleId = Boolean(data.GOOGLE_CLIENT_ID);
    const hasGoogleSecret = Boolean(data.GOOGLE_CLIENT_SECRET);
    if (hasGoogleId !== hasGoogleSecret) {
      ctx.addIssue({
        code: "custom",
        path: [hasGoogleId ? "GOOGLE_CLIENT_SECRET" : "GOOGLE_CLIENT_ID"],
        message:
          "GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET must both be set to enable Google OAuth",
      });
    }
  });

export const envSchema = schema;
export type Env = z.infer<typeof schema>;

export function parseEnv(source: Record<string, string | undefined>): Env {
  return parseEnvWithSchema(schema, source);
}

export function isAdminAuthConfigured(
  e: Pick<Env, "DATABASE_URL" | "BETTER_AUTH_SECRET"> = env
): boolean {
  return Boolean(e.DATABASE_URL && e.BETTER_AUTH_SECRET);
}

export function isGoogleOAuthConfigured(
  e: Pick<Env, "GOOGLE_CLIENT_ID" | "GOOGLE_CLIENT_SECRET"> = env
): boolean {
  return Boolean(e.GOOGLE_CLIENT_ID && e.GOOGLE_CLIENT_SECRET);
}

export function isAdminEmailConfigured(
  e: Pick<Env, "RESEND_API_KEY" | "EMAIL_FROM"> = env
): boolean {
  return Boolean(e.RESEND_API_KEY && e.EMAIL_FROM);
}

// Reference each var explicitly so Next.js can statically inline `NEXT_PUBLIC_*`
// vars into client bundles.
export const env = parseEnv({
  STRIPE_SECRET_KEY: process.env.STRIPE_SECRET_KEY,
  NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL,
  DATABASE_URL: process.env.DATABASE_URL,
  RESEND_API_KEY: process.env.RESEND_API_KEY,
  EMAIL_FROM: process.env.EMAIL_FROM,
  BLOB_READ_WRITE_TOKEN: process.env.BLOB_READ_WRITE_TOKEN,
  BETTER_AUTH_SECRET: process.env.BETTER_AUTH_SECRET,
  BETTER_AUTH_URL: process.env.BETTER_AUTH_URL,
  ADMIN_ALLOWED_EMAILS: process.env.ADMIN_ALLOWED_EMAILS,
  GOOGLE_CLIENT_ID: process.env.GOOGLE_CLIENT_ID,
  GOOGLE_CLIENT_SECRET: process.env.GOOGLE_CLIENT_SECRET,
  NODE_ENV: process.env.NODE_ENV,
});
