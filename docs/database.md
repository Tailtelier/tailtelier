# Database Setup (Neon + Drizzle)

The storefront uses [Neon](https://neon.tech) (serverless Postgres) with
[Drizzle ORM](https://orm.drizzle.team). Right now the database stores **orders**:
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

- **Local dev:** add it to `.env.local` (see `.env.example`).
- **Deployment:** add `DATABASE_URL` as an environment variable in your host
  (Vercel: Project → Settings → Environment Variables; or your platform's equivalent).

## 3. Create the tables

Tables are **not** created automatically when the server starts — migrations are a
deliberate, explicit step. Apply them against your database before (or as part of)
deploying.

The npm scripts load `DATABASE_URL` from `.env.local`, so to run them against
production either populate `.env.local` with the production URL temporarily or set
`DATABASE_URL` in your shell and call `drizzle-kit` directly.

```bash
# Apply the committed migrations in lib/db/migrations/ (recommended for deploys)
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

| Command              | What it does                                                      |
| -------------------- | ----------------------------------------------------------------- |
| `npm run db:generate`| Generate a new SQL migration from changes to `lib/db/schema.ts`.  |
| `npm run db:migrate` | Apply pending migrations in `lib/db/migrations/`.                 |
| `npm run db:push`    | Push the schema straight to the DB without a migration (dev only).|
| `npm run db:studio`  | Open Drizzle Studio to browse data.                               |

Typical schema-change flow:

1. Edit `lib/db/schema.ts`.
2. `npm run db:generate` to create the migration SQL (commit it).
3. `npm run db:migrate` to apply it (locally, and in your deploy pipeline).

## Layout

- `lib/db/schema.ts` — table definitions (`orders`, `order_messages`,
  `site_settings`).
- `lib/db/index.ts` — the Neon-backed Drizzle client (`getDb()`).
- `lib/db/orders.ts` — persists a Checkout Session as an order (idempotent).
- `lib/db/messages.ts` — the order conversation's messages.
- `lib/db/greeting.ts` — posts the automatic chat greeting once per order
  (claimed via `orders.greeting_sent_at`).
- `lib/db/settings.ts` — studio-editable key/value settings (`site_settings`),
  e.g. the per-locale chat greeting edited at `/admin/settings`.
- `lib/db/migrations/` — generated SQL migrations and metadata.
- `drizzle.config.ts` — drizzle-kit configuration.
