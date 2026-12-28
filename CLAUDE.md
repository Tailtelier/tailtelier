# Tailtelier

npm workspaces monorepo for the Tailtelier storefront and studio admin portal.
Next.js 15 (App Router), Stripe Checkout/Refunds, Neon Postgres + Drizzle ORM,
and Resend transactional email. React 19, TypeScript (strict). Component
styling uses Emotion styled-components (`@emotion/styled`); `app/globals.css`
holds only design tokens, resets, and base element styles.

## Workspaces

- `apps/storefront` (`@tailtelier/storefront`) — Customer-facing storefront (`tailtelier.com`, dev port `4321`). Localized with `next-intl` (`en`, `es`, `zh-TW`). Contains **no** admin routes, **no** `adminRouter`, and **no** admin auth secrets.
- `apps/admin` (`@tailtelier/admin`) — Standalone English-only studio admin portal (`admin.tailtelier.com`, dev port `4322`). Deployed as a separate Vercel project so admin cookies, routes, and credentials are isolated from the public storefront. Uses invite-only Better Auth on Neon + Drizzle with mandatory MFA (TOTP 2FA + WebAuthn Passkeys) and optional Google OAuth.
- `packages/shared` (`@tailtelier/shared`) — Shared Drizzle schema/queries/migrations (`src/db/`), order lifecycle & validation rules (`src/orders/`), React Email templates & Resend sender (`src/emails/`), Vercel Blob storage helpers (`src/storage*.ts`), shared base env validators (`src/env.ts`), and locale-agnostic UI primitives (`src/ui/`).

## Commands

Run from the repository root:

```bash
npm run dev              # storefront dev server on PORT 4321
npm run dev:admin        # admin portal dev server on PORT 4322
npm run build            # production build of both storefront and admin
npm run build:storefront # production build of apps/storefront
npm run build:admin      # production build of apps/admin
npm run start            # serve storefront production build on 4321
npm run start:admin      # serve admin production build on 4322
npm run lint             # eslint across shared, storefront, and admin
npm run typecheck        # tsc --noEmit across shared, storefront, and admin
npm test                 # vitest run across shared, storefront, and admin

# Database (Drizzle). Reads DATABASE_URL from root .env.local.
npm run db:generate      # generate a migration from packages/shared/src/db/schema.ts
npm run db:migrate       # apply migrations
npm run db:migrate:http  # apply migrations over Neon HTTP driver
npm run db:push          # push schema directly (dev convenience)
npm run db:seed          # seed sample orders
npm run db:studio        # Drizzle Studio

# Admin user management (invite-only studio accounts)
npm run admin:user:create -- --email you@tailtelier.com [--name "Name"]
npm run admin:user:reset-password -- --email you@tailtelier.com [--password "..."]
npm run admin:user:list
npm run admin:user:revoke -- --email you@tailtelier.com
```

Unit tests run on Vitest (jsdom + React Testing Library), co-located as
`*.test.ts`/`*.test.tsx` next to the code they cover in each workspace. CI
(`.github/workflows/ci.yml`) runs `lint`, `typecheck`, `test`, and builds both
apps on push/PR.

## Architecture & conventions

- **Path aliases:** Inside each app (`apps/storefront`, `apps/admin`), `@/*`
  maps to that app's root. Shared modules are imported from
  `@tailtelier/shared/<subpath>` (e.g. `@tailtelier/shared/db/orders`,
  `@tailtelier/shared/orders/status`). Inside `packages/shared/src/`, use
  relative imports so `drizzle-kit`, Next.js, and Vitest resolve them uniformly.

- **Styling lives in components, not `globals.css`.** Style with Emotion
  `styled` components (see `apps/storefront/components/` and
  `apps/admin/components/`). Do **not** add new rules, utility classes, or
  selectors to `app/globals.css` unless the change is genuinely global: a
  design token, an element-level reset, or a base typography/link default.

- **Everything degrades gracefully.** Stripe, the database, email, and Blob
  storage are all *optional*. Both apps boot and render cleanly with none of
  them configured; the corresponding feature is simply skipped.

- **Environment variables are scoped per app.** Shared base validators live in
  `packages/shared/src/env.ts`; each app extends them with only its own secrets
  (`apps/storefront/lib/env.ts` adds `STRIPE_WEBHOOK_SECRET` and
  `ORDER_ACCESS_SECRET`, never admin auth secrets; `apps/admin/lib/env.ts` adds
  `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `ADMIN_ALLOWED_EMAILS`, and optional
  `GOOGLE_CLIENT_ID`/`GOOGLE_CLIENT_SECRET`, never `STRIPE_WEBHOOK_SECRET` or
  `ORDER_ACCESS_SECRET`). Never read `process.env` directly outside `env.ts` or
  framework-level checks like `NEXT_RUNTIME`.

- **Database is lazy and optional** (`packages/shared/src/db/index.ts`).
  `getDb()` throws only when actually used without `DATABASE_URL`. After
  editing `packages/shared/src/db/schema.ts`, run `npm run db:generate` from
  the repo root — don't hand-edit migrations.

- **Email is best-effort and non-throwing** (`packages/shared/src/emails/index.ts`).
  `sendEmail()` no-ops with a log when `RESEND_API_KEY`/`EMAIL_FROM` are unset
  and swallows Resend errors so a failed send never breaks the flow that
  triggered it. Templates live in `packages/shared/src/emails/*.tsx`.

- **Stripe webhook auto-config.** `apps/storefront/instrumentation.ts` runs
  once at server boot (Node runtime only) and idempotently registers the
  webhook endpoint when `STRIPE_SECRET_KEY` is set. It is skipped on Vercel
  Previews, whose endpoints are managed per Git branch by
  `scripts/preview-webhooks.mjs` (`.github/workflows/preview-webhooks.yml`).

- **Previews share one Stripe sandbox**, so every Preview receives every event.
  Checkout stamps sessions with their Preview (`apps/storefront/lib/preview-scope.ts`)
  and the webhook ignores the rest. Any new webhook event type must apply the
  same `sessionBelongsHere` check before changing data.

- **Storefront component folder structure (`apps/storefront/components/`):**
  - `components/ui/` — styled-only Emotion primitives.
  - `components/` (root) — composite React components.
  - `components/context/` — React context providers (`CartContext`, `OrderStatusContext`).
  - `components/hooks/` — reusable hooks (`useCart`).

- **Automatic chat greeting.** The first message in an order's conversation is
  sent by `packages/shared/src/db/chat-greeting.ts` and edited at `/greeting` in
  the admin portal (stored in `site_settings`; defaults in
  `packages/shared/src/orders/chat-greeting.ts`).

## Claude Code on the web

`.claude/hooks/session-start.sh` (a `SessionStart` hook) materializes scoped
`.env.local` files at the root, `apps/storefront`, and `apps/admin` from
injected env vars and runs `npm install`. It only writes `.env.local` when
`CLAUDE_CODE_REMOTE=true`, so it never clobbers a local developer's files.

## Further docs

- `docs/deployment.md` — Vercel monorepo setup (two projects, Root Directories, Ignored Build Steps).
- `docs/email.md` — email architecture and transactional templates.
- `docs/database.md` — Neon + Drizzle setup.
- `docs/preview-webhooks.md` — Stripe webhooks and database isolation on Vercel Previews.
