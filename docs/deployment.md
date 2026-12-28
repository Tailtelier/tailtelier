# Monorepo Deployment on Vercel

Tailtelier is organized as an npm workspaces monorepo (`apps/storefront`, `apps/admin`, `packages/shared`) and deployed as **two separate Vercel projects** backed by the same GitHub repository. This isolates the studio admin portal onto its own origin, runtime, and environment variables while keeping the database schema, order lifecycle rules, and email templates in sync.

## 1. Existing Storefront Project (`tailtelier` → `tailtelier.com`)

Update the existing Vercel project when merging this change:

1. **Settings → General → Root Directory:** set to `apps/storefront` (keep **Include source files outside of the Root Directory in the Build Step** enabled).
2. **Ignored Build Step:** defined by `ignoreCommand` in `apps/storefront/vercel.json`, which overrides the dashboard setting. It also always builds a redeploy of an unchanged commit, which the Preview webhook automation relies on.
   Admin-only commits will skip rebuilding the storefront; changes in `apps/storefront`, `packages/shared`, or root `package.json` / `package-lock.json` trigger a build.
3. **Settings → Environment Variables:**
   - Do **not** set admin authentication variables (`BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `ADMIN_ALLOWED_EMAILS`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`) on the storefront project.
   - Keep `DATABASE_URL`, `ORDER_ACCESS_SECRET` (32+ random characters, e.g. `openssl rand -base64 32`; dedicated HMAC key for customer `order_access` cookies, configured separately for Production and Preview), `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `NEXT_PUBLIC_SITE_URL`, `RESEND_API_KEY`, `EMAIL_FROM`, and `BLOB_READ_WRITE_TOKEN`.

> **Transition note:** Because Vercel's Root Directory is project-wide (not per-branch), PR preview builds on the existing project will fail until Root Directory is updated to `apps/storefront`. Production on `main` stays live throughout; update Root Directory right before (or immediately after) merging and redeploy.

## 2. Studio Admin Project (`tailtelier-admin` → `admin.tailtelier.com`)

Import `Tailtelier/tailtelier` as a **second** Vercel project:

1. **Settings → General → Root Directory:** set to `apps/admin`.
2. **Settings → Git → Ignored Build Step:** set to:
   ```bash
   git diff "${VERCEL_GIT_PREVIOUS_SHA:-HEAD^}" HEAD --quiet -- . ../../packages/shared ../../package.json ../../package-lock.json || exit 1
   ```
3. **Settings → Domains:** bind `admin.tailtelier.com` (or use a protected `.vercel.app` domain).
4. **Settings → Environment Variables:** configure only admin-needed vars (see `apps/admin/.env.example`):
   - `DATABASE_URL` (Neon Postgres pooled connection; stores orders and Better Auth `admin_*` tables)
   - `BETTER_AUTH_SECRET` (32+ random characters, e.g. `openssl rand -base64 32`; signs `__Host-` session cookies and encrypts TOTP secrets/backup codes/OAuth tokens)
   - `BETTER_AUTH_URL` — set to `https://admin.tailtelier.com` in **Production** and leave **unset** in **Preview** so Better Auth infers each preview origin automatically
   - `ADMIN_ALLOWED_EMAILS` (comma-separated allowlist of studio admin email addresses; removing an email immediately revokes access on the next request)
   - Optional `GOOGLE_CLIENT_ID` & `GOOGLE_CLIENT_SECRET` (Google OAuth for allowlisted studio accounts; add `<BETTER_AUTH_URL>/api/auth/callback/google` as an Authorized Redirect URI)
   - `STRIPE_SECRET_KEY` (for refunds — prefer a Restricted API Key scoped to Refunds write + PaymentIntents read)
   - `NEXT_PUBLIC_SITE_URL=https://tailtelier.com` (for customer links & logo URLs in transactional emails)
   - `RESEND_API_KEY`, `EMAIL_FROM`
   - `BLOB_READ_WRITE_TOKEN` (same Blob store as storefront so customer & studio photos resolve)
   - Do **not** set storefront-only secrets (`STRIPE_WEBHOOK_SECRET`, `ORDER_ACCESS_SECRET`) on the admin project.
5. **Settings → Deployment Protection (Edge Access Gate — `TAIL-45`):**
   - Enable **Vercel Authentication** set to **All Deployments** (Production and Preview) on `tailtelier-admin` (`ssoProtection: { enabled: true, deploymentType: "all" }`). Unauthenticated requests to `admin.tailtelier.com` and preview URLs are blocked at the Vercel edge before reaching Next.js.
   - **Onboarding studio teammates:** invite operators to the Vercel Pro team with a **free `Viewer` seat** (**Team Settings → Members**) so they can pass the Vercel Authentication edge gate without consuming a paid developer seat.
6. **Search-Engine & Cache Isolation (`TAIL-45`):**
   - Every response from `apps/admin` (`/:path*`) sends `X-Robots-Tag: noindex, nofollow, noarchive`, reinforced by `<meta name="robots" content="noindex, nofollow, noarchive">` in `apps/admin/app/layout.tsx` and `Disallow: /` in `/robots.txt`.
   - The root layout exports `dynamic = "force-dynamic"` so no admin page is statically prerendered, and `apps/admin/next.config.mjs` applies `Cache-Control: private, no-store` to `/((?!_next/static|_next/image).*)` (all pages, redirects, `/robots.txt`, and API handlers) while preserving immutable caching for content-hashed `/_next/static/*` assets.
   - `apps/admin/middleware.ts`, `/api/auth/[...all]`, `/api/trpc/[trpc]`, and `/api/photo/upload` also stamp both `X-Robots-Tag` and `Cache-Control: private, no-store` directly on every response as defense-in-depth.
7. **HSTS, Content-Security-Policy & CI Security Checks (`TAIL-52`):**
   - Both `apps/admin` and `apps/storefront` emit `Strict-Transport-Security: max-age=63072000; includeSubDomains` on every route.
   - `apps/admin` enforces a per-request nonce-based `Content-Security-Policy` in `apps/admin/middleware.ts` (`default-src 'self'`, `script-src 'self' 'nonce-…' 'strict-dynamic'`, `style-src 'self' 'nonce-…'`, `style-src-attr 'unsafe-inline'`, `object-src 'none'`, `base-uri 'self'`, `form-action 'self'`, `frame-src 'none'`, `frame-ancestors 'none'`, plus explicit Vercel Blob and carrier favicon origins), forwarding `x-nonce` into `apps/admin/app/layout.tsx` -> `EmotionRegistry`. Non-middleware routes (`/api/:path*`, `/robots.txt`) receive a strict `default-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'` fallback.
   - `apps/storefront` enforces a static-preserving `Content-Security-Policy` in `apps/storefront/next.config.mjs` so public marketing and product pages retain static generation and Vercel CDN caching (`x-vercel-cache: HIT`).
   - CI (`.github/workflows/ci.yml`) runs a blocking `security` job (`npm audit --audit-level=high`), backed by `.github/dependabot.yml` plus GitHub Dependabot alerts, automated security updates, secret scanning, and push protection.
8. **Remaining hardening (tracked in `TAIL-46`–`TAIL-47`):** add admin audit logging (`TAIL-46`) and split Stripe/Neon/Resend credentials into least-privilege keys per project (`TAIL-47`).

### Admin Authentication & Onboarding (`TAIL-44`)

`apps/admin` uses invite-only per-user authentication via **Better Auth** on Neon Postgres + Drizzle with open signup disabled, server-side revocable sessions (`__Host-tailtelier_admin.session_token` with `HttpOnly; Secure; SameSite=Lax; Path=/` in production and cookie caching disabled), database-backed brute-force rate limiting (`admin_rate_limits`), and mandatory server-side MFA enforcement:

1. **Run Drizzle migrations** against the target Neon database before deploying:
   ```bash
   npm run db:migrate        # or `npm run db:migrate:http` behind HTTPS-only proxies
   ```
2. **Allowlist the studio user's email** in `ADMIN_ALLOWED_EMAILS` in Vercel (and locally in `apps/admin/.env.local`).
3. **Provision an invite-only password account** (or let an allowlisted user sign in with Google OAuth when configured):
   ```bash
   npm run admin:user:create -- --email founder@tailtelier.com --name "Founder"
   ```
   The CLI hashes the password with Better Auth's scrypt hasher and prints a one-time generated password (unless `--password` is supplied).
4. **Complete MFA enrollment on first sign-in:** signing in with email + password redirects to `/mfa-setup`, where the user must enroll a **TOTP authenticator app** (with one-time backup codes) or a **WebAuthn Passkey** (`userVerification: "required"`) before `/orders`, `/orders/[id]`, `/api/trpc/*`, or `/api/photo/upload` become accessible.
5. **Manage users, passwords & revoke sessions:**
   - Users can change their password and manage TOTP, backup codes, passkeys, and active sessions at `/security`.
   - When `RESEND_API_KEY` and `EMAIL_FROM` are configured, allowlisted users can request a single-use 30-minute password reset link from **Forgot password?** on `/login` (completing at `/reset-password`, which immediately revokes all existing sessions while keeping MFA intact).
   - Operators can audit accounts, reset passwords, and immediately revoke all active Postgres sessions for any user from the CLI:
     ```bash
     npm run admin:user:list
     npm run admin:user:reset-password -- --email founder@tailtelier.com
     npm run admin:user:revoke -- --email founder@tailtelier.com
     ```
   - Removing an email from `ADMIN_ALLOWED_EMAILS` and redeploying also blocks all existing sessions (and password reset emails) for that account immediately.

## 3. Preview Webhooks

Each storefront Preview branch gets its own Stripe sandbox webhook endpoint, signing secret, and database check. See [`preview-webhooks.md`](./preview-webhooks.md) for setup.

## 4. Dependabot Preview Deployments

Both `apps/storefront/vercel.json` and `apps/admin/vercel.json` set `"git": { "deploymentEnabled": { "dependabot/**": false } }` so Dependabot PRs do not automatically trigger Vercel preview builds (or Neon preview database branches) on every lockfile bump.

- All other branches (including `main` and regular feature PRs) continue deploying automatically.
- If a Dependabot PR needs a preview (for example, a major framework upgrade), trigger one manually from **Vercel Dashboard → Project → Deployments → Create Deployment** using the PR's branch name or commit SHA.
