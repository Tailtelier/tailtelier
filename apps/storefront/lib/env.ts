import { z } from "zod";
import {
  emptyToUndefined,
  parseEnvWithSchema,
  sharedEnvFields,
} from "@tailtelier/shared/env";

// Single source of truth for storefront environment variables. Extends the
// shared service vars with storefront-only secrets (Stripe webhook signing) and
// deliberately excludes admin-only credentials such as BETTER_AUTH_SECRET.
const schema = z.object({
  ...sharedEnvFields,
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
});

export const envSchema = schema;
export type Env = z.infer<typeof schema>;

export function parseEnv(source: Record<string, string | undefined>): Env {
  return parseEnvWithSchema(schema, source);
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
  BLOB_READ_WRITE_TOKEN: process.env.BLOB_READ_WRITE_TOKEN,
});
