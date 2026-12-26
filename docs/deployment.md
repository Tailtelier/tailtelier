# Monorepo Deployment on Vercel

Tailtelier is organized as an npm workspaces monorepo (`apps/storefront`, `apps/admin`, `packages/shared`) and deployed as **two separate Vercel projects** backed by the same GitHub repository. This isolates the studio admin portal onto its own origin, runtime, and environment variables while keeping the database schema, order lifecycle rules, and email templates in sync.

## 1. Existing Storefront Project (`tailtelier` → `tailtelier.com`)

Update the existing Vercel project when merging this change:

1. **Settings → General → Root Directory:** set to `apps/storefront` (keep **Include source files outside of the Root Directory in the Build Step** enabled).
2. **Settings → Git → Ignored Build Step:** set to:
   ```bash
   git diff "${VERCEL_GIT_PREVIOUS_SHA:-HEAD^}" HEAD --quiet -- . ../../packages/shared ../../package.json ../../package-lock.json || exit 1
   ```
   Admin-only commits will skip rebuilding the storefront; changes in `apps/storefront`, `packages/shared`, or root `package.json` / `package-lock.json` trigger a build.
3. **Settings → Environment Variables:**
   - Do **not** set admin authentication variables (`BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `ADMIN_ALLOWED_EMAILS`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`) on the storefront project.
   - Keep `DATABASE_URL`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `NEXT_PUBLIC_SITE_URL`, `RESEND_API_KEY`, `EMAIL_FROM`, and `BLOB_READ_WRITE_TOKEN`.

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
   - Do **not** set `STRIPE_WEBHOOK_SECRET` on the admin project.

### Admin Authentication & Onboarding (`TAIL-44`)

`apps/admin` uses invite-only per-user authentication via **Better Auth** on Neon Postgres + Drizzle with open signup disabled, server-side revocable sessions (`__Host-tailtelier_admin.session_token` with `HttpOnly; Secure; SameSite=Strict; Path=/` in production and cookie caching disabled), database-backed brute-force rate limiting (`admin_rate_limits`), and mandatory server-side MFA enforcement:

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
5. **Manage users & revoke sessions:**
   - Users can manage TOTP, backup codes, passkeys, and active sessions at `/security`.
   - Operators can audit accounts and immediately revoke all active Postgres sessions for any user from the CLI:
     ```bash
     npm run admin:user:list
     npm run admin:user:revoke -- --email founder@tailtelier.com
     ```
   - Removing an email from `ADMIN_ALLOWED_EMAILS` and redeploying also blocks all existing sessions for that account immediately.
6. **Recommended hardening (tracked in `TAIL-45`–`TAIL-47`):** enable Deployment Protection (Vercel Authentication on Production) or Cloudflare Access / Vercel WAF rules on `tailtelier-admin`, and split Stripe/Neon/Resend credentials into least-privilege keys per project.
