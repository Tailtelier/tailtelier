import { z } from "zod";
import {
  emptyToUndefined,
  parseEnvWithSchema,
  sharedEnvFields,
} from "@tailtelier/shared/env";

// Single source of truth for studio admin environment variables. Extends the
// shared service vars with admin-only secrets (ADMIN_PASSWORD) and deliberately
// excludes storefront-only credentials such as STRIPE_WEBHOOK_SECRET.
const schema = z.object({
  ...sharedEnvFields,
  // Password that gates the studio admin portal. Also used as the key that
  // signs the admin session cookie (see lib/auth.ts; replaced by per-user auth
  // + MFA in TAIL-44). When unset, the portal is disabled (middleware 404s all
  // routes).
  ADMIN_PASSWORD: z.preprocess(
    emptyToUndefined,
    z
      .string()
      .min(8, "ADMIN_PASSWORD must be at least 8 characters")
      .optional()
  ),
});

export const envSchema = schema;
export type Env = z.infer<typeof schema>;

export function parseEnv(source: Record<string, string | undefined>): Env {
  return parseEnvWithSchema(schema, source);
}

// Reference each var explicitly so Next.js can statically inline `NEXT_PUBLIC_*`
// vars into client bundles.
export const env = parseEnv({
  STRIPE_SECRET_KEY: process.env.STRIPE_SECRET_KEY,
  NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL,
  DATABASE_URL: process.env.DATABASE_URL,
  RESEND_API_KEY: process.env.RESEND_API_KEY,
  EMAIL_FROM: process.env.EMAIL_FROM,
  ADMIN_PASSWORD: process.env.ADMIN_PASSWORD,
  BLOB_READ_WRITE_TOKEN: process.env.BLOB_READ_WRITE_TOKEN,
});
