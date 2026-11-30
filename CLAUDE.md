# Tailtelier

Next.js 15 (App Router) storefront for custom pet-portrait jewelry. Stripe
Checkout for payments, Neon Postgres + Drizzle ORM for order persistence, and
Resend for transactional email. React 19, TypeScript (strict). Component
styling uses Emotion styled-components (`@emotion/styled`); `app/globals.css`
holds only design tokens, resets, and base element styles.

## Commands

```bash
npm run dev        # dev server on PORT 4321 (not 3000)
npm run build      # production build — the closest thing to a full check
npm run start      # serve the production build on 4321
npm run typecheck  # tsc --noEmit — run this to verify type-level changes
npm run lint       # next lint (note: no ESLint config is committed yet)
npm test           # vitest run — the unit-test suite (one shot)
npm run test:watch # vitest in watch mode while developing

# Database (Drizzle). These require .env.local to exist (--env-file).
npm run db:generate  # generate a migration from schema.ts changes
npm run db:migrate   # apply migrations
npm run db:push      # push schema directly (dev convenience)
npm run db:studio    # Drizzle Studio
```

Unit tests run on Vitest (jsdom + React Testing Library), co-located as
`*.test.ts`/`*.test.tsx` next to the code they cover (config in
`vitest.config.ts`). The suite covers pure logic (formatting, env/checkout
validation, product lookup, webhook URL/secret rules), the cart hook
(`components/hooks/useCart.ts` + `components/context/CartContext.tsx`), and
presentational components. CI
(`.github/workflows/ci.yml`) runs `typecheck` + `test` on push/PR. After
changes, verify with `npm test` and `npm run typecheck`, and for anything
non-trivial `npm run build`.

## Architecture & conventions

- **Path alias:** `@/*` maps to the repo root (e.g. `import { env } from "@/lib/env"`).
- **Styling lives in components, not `globals.css`.** Style with Emotion
  `styled` components (see any file under `components/` and the
  `EmotionRegistry`). Do **not** add new rules, utility classes, or selectors to
  `app/globals.css` unless the change is genuinely global: a design token
  (the `:root` CSS variables), an element-level reset, or a base typography/link
  default. Anything scoped to a component — layout, colors, spacing, variants —
  belongs in a `styled` component, reusing the `--*` tokens. Reach for the
  existing shared utility class (`.container`) and shared styled
  components (`Button`/`ButtonLink` in `components/ui/Button.tsx`, `Eyebrow` in
  `components/ui/Eyebrow.tsx`, `Announce` in `components/ui/Announce.tsx`) rather
  than duplicating them. When in doubt, prefer a styled component over a new
  global rule.

- **Everything degrades gracefully.** Stripe, the database, and email are all
  *optional*. The app boots and the marketing site works with none of them
  configured; the corresponding feature is simply skipped. Preserve this — do
  not introduce hard dependencies on these services at import/boot time.

- **Environment variables go through `lib/env.ts` — never read `process.env`
  directly** (except the framework-level checks like `NEXT_RUNTIME`). That file
  is the single source of truth: it validates each var's *format* with Zod when
  set, treats empty strings as unset, and lists every var explicitly so Next.js
  can inline `NEXT_PUBLIC_*` into client bundles. Adding a new var means adding
  it to the schema there (and to `.env.example`).

- **Database is lazy and optional** (`lib/db/index.ts`). `getDb()` throws only
  when actually used without `DATABASE_URL`. Schema and types live in
  `lib/db/schema.ts`; orders are immutable snapshots (resolved line items stored
  as JSON, not FKs into mutable product data). `stripeSessionId` is unique so
  webhook retries are idempotent. After editing `schema.ts`, run
  `npm run db:generate` to create a migration — don't hand-edit migrations.

- **Email is best-effort and non-throwing** (`lib/email.ts`). `sendEmail()`
  no-ops with a log when `RESEND_API_KEY`/`EMAIL_FROM` are unset and swallows
  Resend errors so a failed send never breaks the flow that triggered it. Keep
  this contract: a send must never throw into a request handler. Templates are
  React Email components in `lib/emails/*.tsx`. See `docs/email.md`.

- **Stripe webhook auto-config.** `instrumentation.ts` runs once at server boot
  (Node runtime only) and idempotently registers the webhook endpoint via
  `lib/stripe-webhook.ts` when `STRIPE_SECRET_KEY` is set. Webhook events are
  handled in `app/api/webhooks/stripe/route.ts` → `lib/stripe-webhook.ts`;
  `checkout.session.completed` persists the order and sends the confirmation
  email (gated on a *new* DB row so retries don't resend).

- **Layout:** `app/` is the App Router (routes + API route handlers under
  `app/api/`). `components/` holds the UI; products are defined statically in
  `lib/products.tsx`. Orders have a customer-facing confirmation conversation
  (`app/orders/[id]`, `components/OrderConversation.tsx`).

- **Component folder structure.** `components/` is split by kind:
  - `components/ui/` — **styled-only primitives**: files that export only
    Emotion `styled` components and no composing React component (e.g.
    `Button`/`ButtonLink`, `Eyebrow`, `Section`, `Announce`, `Chat`, `BuyForm`,
    `ProductDetail`, `OrderDetailLayout`). These are the reusable building
    blocks consumed by composite components and pages.
  - `components/` (root) — **composite components**: files that export a React
    function component composing children and other components (e.g. `Hero`,
    `Header`, `Footer`, `Faq`, `ProductCard`, `OrderConversation`).
  - `components/context/` — React context providers (`CartContext` exposing
    `CartProvider`, `EmotionRegistry`).
  - `components/hooks/` — reusable hooks (`useCart`).
  - `components/admin/` — admin-only UI, self-contained.

  When adding a component, place it by kind: a pure styled primitive goes in
  `ui/`; anything that renders JSX/composes other components stays at the root.

## Claude Code on the web

`.claude/hooks/session-start.sh` (a `SessionStart` hook) materializes
`.env.local` from injected env vars and runs `npm install` so the dev server,
build, and DB scripts work in web sessions. It only writes `.env.local` when
`CLAUDE_CODE_REMOTE=true`, so it never clobbers a local developer's file.

## Testing protected preview deployments

Preview URLs sit behind Vercel Deployment Protection. The project is on the
Hobby plan, so people outside the Vercel team (collaborators, and agents
driving a browser) get in with the Protection Bypass for Automation secret.
Pass it **once, as query params on the first navigation** — this is also the
link format to share with collaborators:
`?x-vercel-protection-bypass=<secret>&x-vercel-set-bypass-cookie=true`. That
sets a cookie scoped to the preview host, and the rest of the session rides on
it; without `x-vercel-set-bypass-cookie` only the first page gets through and
its CSS, JS, images, and API calls are all blocked. Do **not** send `x-vercel-protection-bypass` as a header on every request
(Playwright `extraHTTPHeaders`, a header-injecting extension): the browser
also attaches it to the cross-origin photo upload to `vercel.com/api/blob`,
whose CORS preflight doesn't allow that header, so the upload fails (and the
secret goes to every other site the browser visits). If you must use the
header, add it only to requests for the preview hosts: `page.route` in
Playwright, or a URL filter on the rule in ModHeader/Requestly (e.g. regex
`^https://tailtelier-.*-tonylin0826s-projects\.vercel\.app/`). The photo upload route deliberately registers no Blob
upload-completed callback, since Blob's server can't get past protection (see
`app/api/photo/upload/route.ts`).

## Further docs

- `docs/email.md` — email architecture and the roadmap of remaining emails.
- `docs/database.md` — Neon + Drizzle setup.
