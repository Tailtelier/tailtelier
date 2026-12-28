# Stripe Webhooks on Vercel Previews

Each storefront pull request gets its own Stripe sandbox webhook endpoint, pointing at the branch's stable Vercel URL and backed by the branch's own Neon database. `.github/workflows/preview-webhooks.yml` runs `scripts/preview-webhooks.mjs` to create it and, when the pull request closes, remove it.

The automation is **off until the repository variables below are set**.

## Setup (once)

1. **GitHub → Settings → Secrets and variables → Actions**

   | Kind | Name | Value |
   | --- | --- | --- |
   | Secret | `STRIPE_SANDBOX_SECRET_KEY` | `sk_test_…`, or `rk_test_…` with Webhook Endpoints write. Must belong to the **same sandbox** as the storefront's Preview `STRIPE_SECRET_KEY`. Live keys are refused. |
   | Secret | `VERCEL_TOKEN` | Vercel access token scoped to the team |
   | Secret | `NEON_API_KEY` | Neon API key, preferably scoped to the project |
   | Variable | `VERCEL_TEAM_ID` | `team_…` |
   | Variable | `VERCEL_STOREFRONT_PROJECT_ID` | `prj_…` of the **storefront** project |
   | Variable | `NEON_PROJECT_ID` | Neon project id |

2. **Vercel → storefront project**
   - **Deployment Protection:** create a *Protection Bypass for Automation* secret if Previews are protected.
   - **Environment Variables:** *Automatically expose System Environment Variables* must be on. `STRIPE_SECRET_KEY` for Preview must be a sandbox key, and `NEXT_PUBLIC_SITE_URL` must be unset for Preview so checkout returns to the Preview.
3. **Neon–Vercel integration:** must create a branch per Preview (`preview/<git-branch>`).

Anyone who can push a branch to this repository can change what the workflow runs, and so could use these secrets. Forks never receive them.

## How it works

**On open, reopen and push**, the script waits for the branch's Vercel build, then:

1. finds the branch's Neon compute (`preview/<git-branch>`);
2. creates or updates the Stripe endpoint for `https://<branch-url>/api/webhooks/stripe`;
3. stores `STRIPE_WEBHOOK_SECRET` and `PREVIEW_DATABASE_ENDPOINT_ID` in Vercel, scoped to Preview **and** that one Git branch;
4. deploys the same commit again if those variables changed, since a deployment only sees variables that existed when it was created;
5. sends an unsigned request to confirm the route is reachable through Deployment Protection.

Normally only the first run changes anything. Later pushes find everything current.

**On close or merge**, it deletes the endpoint and both variables, unless another open pull request uses the branch. A daily sweep does the same for anything left behind: GitHub doesn't run `pull_request` workflows when a pull request with merge conflicts is closed.

Neon branches are not deleted here. The Neon–Vercel integration owns them.

## Isolation

| Risk | Protection |
| --- | --- |
| Stripe sends every sandbox event to **every** endpoint, each validly signed | Checkout stamps `metadata.preview_deployment` with the branch URL. The webhook acknowledges and ignores sessions stamped for another deployment, or not stamped at all. |
| A Preview falls back to another database, such as Production's | `DATABASE_URL` must match `PREVIEW_DATABASE_ENDPOINT_ID`. On a mismatch all storefront database access is refused, and the webhook returns `503` so Stripe retries. |
| The same event arrives twice | One endpoint per branch, and orders are inserted with `ON CONFLICT DO NOTHING` on the unique Stripe session id. The confirmation email is sent only when a row was inserted. |
| The automation touches Production | It accepts only test keys, changes only endpoints carrying its own metadata, and writes only branch-scoped Preview variables. Production also ignores stamped sessions. |

## Limits

- Stripe allows **16 webhook endpoints per account**, so roughly that many storefront pull requests can be open at once.
- Branches created before this feature are skipped until `main` is merged into them, because their code lacks the isolation checks.
- Admin-only and Dependabot pull requests have no storefront Preview and get no endpoint.
- Migrations are not run on Preview branches.
- Rotating the bypass secret breaks delivery to a Preview until its next push, or until its latest workflow run is re-run.
