import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import * as schema from "./schema";
import { sharedEnv as env } from "../env";
import { checkPreviewDatabase } from "./preview-guard";

// Serverless-friendly Postgres client backed by Neon's HTTP driver. Each query
// is a stateless fetch, which suits short-lived Next.js route handlers and
// avoids connection-pool exhaustion on serverless.
//
// `DATABASE_URL` is read lazily so the app (and Stripe-only flows) can boot
// without a database configured; the error only surfaces when the db is used.
let cached: ReturnType<typeof createDb> | null = null;

function createDb() {
  const url = env.DATABASE_URL;
  if (!url) {
    throw new Error(
      "DATABASE_URL is not set. Add your Neon connection string to .env.local."
    );
  }
  // A Preview wired to another branch's database (or Production's) must not
  // read or write it.
  if (checkPreviewDatabase(env) === "mismatch") {
    throw new Error(
      "DATABASE_URL does not point at this Preview's Neon branch — refusing to connect."
    );
  }
  return drizzle(neon(url), { schema });
}

export function getDb() {
  if (!cached) cached = createDb();
  return cached;
}

export { schema };
