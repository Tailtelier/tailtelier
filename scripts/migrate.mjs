// Applies pending Drizzle migrations using the Neon HTTP driver.
//
// This mirrors `drizzle-kit migrate`, but drizzle-kit drives migrations through
// the Neon serverless *websocket* driver, which can hang in environments where
// only plain outbound HTTPS is available (e.g. behind a proxy). The HTTP driver
// is the same one the app uses at runtime, so this runs reliably everywhere.
//   npm run db:migrate:http
import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import { migrate } from "drizzle-orm/neon-http/migrator";

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("DATABASE_URL is not set.");
  process.exit(1);
}

const db = drizzle(neon(url));

await migrate(db, { migrationsFolder: "./packages/shared/src/db/migrations" });
console.log("Migrations applied successfully.");
