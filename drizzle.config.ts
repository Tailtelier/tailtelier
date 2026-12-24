import type { Config } from "drizzle-kit";

// drizzle-kit reads DATABASE_URL from the environment. For local CLI usage,
// load it from .env.local first, e.g.:
//   node --env-file=.env.local node_modules/.bin/drizzle-kit generate
// (the npm scripts in package.json do this for you).
export default {
  schema: "./packages/shared/src/db/schema.ts",
  out: "./packages/shared/src/db/migrations",
  dialect: "postgresql",
  dbCredentials: {
    url: process.env.DATABASE_URL!,
  },
} satisfies Config;
