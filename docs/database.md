# Database Setup (Neon + Drizzle)

The storefront and admin apps share [Neon](https://neon.tech) (serverless Postgres) with
[Drizzle ORM](https://orm.drizzle.team) via `@tailtelier/shared`. Right now the database stores **orders** and **order_messages**:
each completed Stripe Checkout Session is persisted by the webhook handler.

The database is **optional** — the app boots and checkout works without it; orders
just aren't recorded. To enable persistence, set `DATABASE_URL` and create the tables.

## 1. Create a Neon database

1. Sign up at <https://console.neon.tech> and create a project (any region near
   your deployment).
2. Open **Connection Details** and copy the **Pooled connection** string. It looks like:

   ```
   postgresql://user:password@ep-xxx-pooler.region.aws.neon.tech/dbname?sslmode=require
   ```

   Use the **pooled** string (host contains `-pooler`) — it's the right choice for
   serverless / many short-lived connections.

## 2. Configure the connection string

Set `DATABASE_URL` to the Neon connection string.

- **Local dev:** add it to `.env.local` at the repo root (for `npm run db:*` scripts) and to `apps/storefront/.env.local` / `apps/admin/.env.local`.
- **Deployment:** add `DATABASE_URL` as an environment variable in each Vercel project (storefront and admin).

## 3. Create the tables

Tables are **not** created automatically when the server starts — migrations are a
deliberate, explicit step. Apply them against your database before (or as part of)
deploying.

The npm scripts load `DATABASE_URL` from `.env.local`, so to run them against
production either populate `.env.local` with the production URL temporarily or set
`DATABASE_URL` in your shell and call `drizzle-kit` directly.

```bash
# Apply the committed migrations in packages/shared/src/db/migrations/ (recommended for deploys)
npm run db:migrate

# Or, run drizzle-kit directly with an explicit URL (e.g. in CI):
DATABASE_URL="postgresql://...?sslmode=require" \
  node_modules/.bin/drizzle-kit migrate
```

You only need to do this once per database, and again whenever new migrations are added.

### Recommended: run migrations in your deploy pipeline

Add a release/deploy step that runs `drizzle-kit migrate` with `DATABASE_URL` set,
before the new server version goes live. Run it as a one-off release command rather
than at server startup, so multiple serverless instances don't race to migrate on
cold start.

## Day-to-day commands

| Command              | What it does                                                                  |
| -------------------- | ----------------------------------------------------------------------------- |
| `npm run db:generate`| Generate a new SQL migration from changes to `packages/shared/src/db/schema.ts`. |
| `npm run db:migrate` | Apply pending migrations in `packages/shared/src/db/migrations/`.             |
| `npm run db:push`    | Push the schema straight to the DB without a migration (dev only).            |
| `npm run db:studio`  | Open Drizzle Studio to browse data.                                           |

Typical schema-change flow:

1. Edit `packages/shared/src/db/schema.ts`.
2. `npm run db:generate` to create the migration SQL (commit it).
3. `npm run db:migrate` to apply it (locally, and in your deploy pipeline).

## Layout

- `packages/shared/src/db/schema.ts` — table definitions (`orders`, `order_messages`, `admin_audit_logs`, and studio admin auth tables `admin_users`, `admin_sessions`, `admin_accounts`, `admin_verifications`, `admin_two_factors`, `admin_passkeys`, `admin_rate_limits`).
- `packages/shared/src/db/index.ts` — the Neon-backed Drizzle client (`getDb()`).
- `packages/shared/src/db/orders.ts` — order queries & idempotent Stripe Checkout persistence.
- `packages/shared/src/db/messages.ts` — order conversation persistence & DTOs.
- `packages/shared/src/db/audit-logs.ts` — append-only studio admin audit log persistence.
- `packages/shared/src/db/migrations/` — generated SQL migrations and metadata.
- `drizzle.config.ts` — drizzle-kit configuration.
