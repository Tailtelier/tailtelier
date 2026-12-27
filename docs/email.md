# Email

Transactional email is sent via [Resend](https://resend.com) with
[React Email](https://react.email) templates.

## Architecture

- **`lib/env.ts`** — validates `RESEND_API_KEY` (must start with `re_`) and
  `EMAIL_FROM`. Both optional; the app runs without them.
- **`lib/email.ts`** — `sendEmail()` helper. Lazily creates and caches the
  Resend client (mirrors `lib/db/index.ts`). It is **best-effort and
  non-throwing**: it no-ops with a log when `RESEND_API_KEY`/`EMAIL_FROM` are
  unset, and catches Resend errors so a failed send never breaks the flow that
  triggered it. `isEmailConfigured()` reports whether both vars are set.
- **`lib/emails/*.tsx`** — one React Email component per email.

## Configuration

Set in `.env.local` (see `.env.example`):

```
RESEND_API_KEY=re_...
EMAIL_FROM=Tailtelier <orders@tailtelier.com>
```

The `EMAIL_FROM` domain must be **verified in Resend**
(https://resend.com/domains) or delivery will fail in production. With the
vars unset, the app behaves exactly as before — email is silently skipped.

## Implemented

### #1 — Order confirmation / receipt ✅

- Template: `lib/emails/order-confirmation.tsx`
- Sent from `recordOrderFromSession` (`lib/db/orders.ts`) on
  `checkout.session.completed`, after the order is persisted.
- **Idempotent**: the email is gated on the DB insert creating a *new* row, so
  Stripe webhook retries don't resend. (With no `DATABASE_URL` there's nothing
  to dedupe against, so a retry could resend — acceptable for the DB-less
  path.)

### #2 — Shipping / fulfillment notification ✅

- Template: `lib/emails/order-shipped.tsx`
- Sent from the admin `updateStatus` tRPC procedure (`lib/trpc/routers/admin.ts`)
  when an order moves to the `shipped` status.
- Includes a "Track your shipment" CTA when a tracking link was attached (the
  optional `trackingUrl` column on `orders`); otherwise it simply tells the
  customer their order is on its way. Best-effort via `sendEmail()`, so a failed
  send never breaks the status update.

### #3 — In production ✅

- Template: `lib/emails/order-in-production.tsx`
- Sent from the admin `updateStatus` tRPC procedure (`lib/trpc/routers/admin.ts`)
  when an order moves to the `in_production` status. Tells the customer the
  studio has started handcrafting their keepsake. Best-effort via `sendEmail()`.

### #4 — Cancellation / refund confirmation ✅

- Template: `lib/emails/order-cancelled.tsx`
- Sent from the admin `cancelOrder` tRPC procedure (`lib/trpc/routers/admin.ts`)
  when the studio cancels an order. Triggered from the cancellation flow rather
  than Stripe's `charge.refunded` webhook, because cancellation is an
  admin-driven action and the refund (when the studio opts in) is issued inline
  in the same mutation.
- When a full Stripe refund was issued, the email confirms the returned amount;
  otherwise it simply confirms the cancellation. Best-effort via `sendEmail()`,
  so a failed send never breaks the cancellation.

### #5 — Admin password reset ✅

- Template: `packages/shared/src/emails/admin-password-reset.tsx`
- Sent from Better Auth's `emailAndPassword.sendResetPassword` hook
  (`apps/admin/lib/auth.ts`) when an allowlisted studio admin requests a
  password reset from `/login`.
- Single-use link expires in 30 minutes; completing the reset at
  `/reset-password` immediately revokes all existing Postgres admin sessions
  while preserving MFA settings. Best-effort via `sendEmail()`, and hidden from
  `/login` when `RESEND_API_KEY` or `EMAIL_FROM` are unset.

## TODO — remaining emails

Build order roughly by value. Each new email is a `lib/emails/*.tsx` template
plus a trigger; reuse `sendEmail()`.
- [ ] **#5 Payment failed / action required** — prefer enabling **Stripe's
      built-in customer emails** (Smart Retries) over building this, unless full
      branding control is needed. If self-built, trigger on
      `payment_intent.payment_failed`.
- [ ] **#6 Newsletter welcome / double opt-in** — make `components/Newsletter.tsx`
      real (it currently fakes success). Add a `/api/newsletter` route that adds
      the address to a Resend Audience and sends a welcome email.
- [ ] **#7 Abandoned cart** — needs an email captured pre-checkout (the cart in
      `components/context/CartContext.tsx` has none yet) plus a scheduled job.
- [ ] **#8 Review request** — N days after delivery; tie to the `Reviews`
      component. Needs delivery tracking (#2) + scheduling.
- [ ] **#9 Back-in-stock / restock** — only once inventory tracking exists.

## Testing locally

With `RESEND_API_KEY`/`EMAIL_FROM` unset, sends are logged and skipped — useful
for exercising the flow without sending. To preview templates in a browser,
run React Email's dev server, or send to a real address with a Resend test key.
