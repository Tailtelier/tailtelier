import { z } from "zod";
import {
  emptyToUndefined,
  parseEnvWithSchema,
  sharedEnvFields,
} from "@tailtelier/shared/env";

// Single source of truth for storefront environment variables. Extends the
// shared service vars with storefront-only secrets (Stripe webhook signing,
// customer order cookie signing) and deliberately excludes admin-only
// credentials such as BETTER_AUTH_SECRET.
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
  // Dedicated HMAC signing secret for customer `order_access` cookies.
  // Optional so the marketing site boots cleanly without it; order lookup and
  // customer order endpoints fail closed when unset.
  ORDER_ACCESS_SECRET: z.preprocess(
    emptyToUndefined,
    z
      .string()
      .min(32, "ORDER_ACCESS_SECRET must be at least 32 characters")
      .optional()
  ),
  // Runtime and Vercel platform variables captured here so downstream modules
  // never read `process.env` directly.
  NODE_ENV: z.preprocess(emptyToUndefined, z.string().optional()),
  VERCEL_BRANCH_URL: z.preprocess(emptyToUndefined, z.string().optional()),
  VERCEL_URL: z.preprocess(emptyToUndefined, z.string().optional()),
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
  ORDER_ACCESS_SECRET: process.env.ORDER_ACCESS_SECRET,
  NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL,
  DATABASE_URL: process.env.DATABASE_URL,
  RESEND_API_KEY: process.env.RESEND_API_KEY,
  EMAIL_FROM: process.env.EMAIL_FROM,
  BLOB_READ_WRITE_TOKEN: process.env.BLOB_READ_WRITE_TOKEN,
  NODE_ENV: process.env.NODE_ENV,
  VERCEL_ENV: process.env.VERCEL_ENV,
  PREVIEW_DATABASE_ENDPOINT_ID: process.env.PREVIEW_DATABASE_ENDPOINT_ID,
  VERCEL_BRANCH_URL: process.env.VERCEL_BRANCH_URL,
  VERCEL_URL: process.env.VERCEL_URL,
});
