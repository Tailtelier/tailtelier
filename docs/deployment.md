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
   - **Remove `ADMIN_PASSWORD`** (the storefront no longer serves `/admin` or accepts admin credentials).
   - Keep `DATABASE_URL`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `NEXT_PUBLIC_SITE_URL`, `RESEND_API_KEY`, `EMAIL_FROM`, and `BLOB_READ_WRITE_TOKEN`.

> **Transition note:** Because Vercel's Root Directory is project-wide (not per-branch), PR preview builds on the existing project will fail until Root Directory is updated to `apps/storefront`. Production on `main` stays live throughout; update Root Directory right before (or immediately after) merging and redeploy.

## 2. New Studio Admin Project (`tailtelier-admin` → `admin.tailtelier.com`)

Import `Tailtelier/tailtelier` as a **second** Vercel project:

1. **Settings → General → Root Directory:** set to `apps/admin`.
2. **Settings → Git → Ignored Build Step:** set to:
   ```bash
   git diff "${VERCEL_GIT_PREVIOUS_SHA:-HEAD^}" HEAD --quiet -- . ../../packages/shared ../../package.json ../../package-lock.json || exit 1
   ```
3. **Settings → Domains:** bind `admin.tailtelier.com` (or use a protected `.vercel.app` domain).
4. **Settings → Environment Variables:** configure only admin-needed vars (see `apps/admin/.env.example`):
   - `ADMIN_PASSWORD` (replaced by per-user auth + MFA in `TAIL-44`)
   - `DATABASE_URL`
   - `STRIPE_SECRET_KEY` (for refunds)
   - `NEXT_PUBLIC_SITE_URL=https://tailtelier.com` (for customer links & logo URLs in transactional emails)
   - `RESEND_API_KEY`, `EMAIL_FROM`
   - `BLOB_READ_WRITE_TOKEN` (same Blob store as storefront so customer & studio photos resolve)
   - Do **not** set `STRIPE_WEBHOOK_SECRET` on the admin project.
5. **Recommended hardening (tracked in `TAIL-44`–`TAIL-47`):** enable Deployment Protection (Vercel Authentication on Production) or Cloudflare Access / Vercel WAF rules on `tailtelier-admin`, and split Stripe/Neon/Resend credentials into least-privilege keys per project.
