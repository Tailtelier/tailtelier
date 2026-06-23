import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import * as schema from "./schema";
import { getDatabaseUrl } from "@/lib/env";

// Serverless-friendly Postgres client backed by Neon's HTTP driver. Each query
// is a stateless fetch, which suits short-lived Next.js route handlers and
// avoids connection-pool exhaustion on serverless.
//
// `DATABASE_URL` is read lazily so the app (and Stripe-only flows) can boot
// without a database configured; the error only surfaces when the db is used.
let cached: ReturnType<typeof createDb> | null = null;

function createDb() {
  const url = getDatabaseUrl();
  if (!url) {
    throw new Error(
      "DATABASE_URL is not set. Add your Neon connection string to .env.local."
    );
  }
  return drizzle(neon(url), { schema });
}

export function getDb() {
  if (!cached) cached = createDb();
  return cached;
}

// True when a database connection string is configured. Lets callers degrade
// gracefully (e.g. skip order persistence) instead of throwing.
export function isDbConfigured(): boolean {
  return getDatabaseUrl() !== null;
}

export { schema };
