# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Primary (Storefront — `apps/storefront`, `tailtelier.com`):** Pet parents purchasing custom solid-metal pet portrait keepsakes — including everyday pet owners, memorial buyers honoring a pet who has passed, and gift-givers ordering for a loved one. They arrive with a favorite photo on their phone or computer and want confidence that their pet's likeness will be captured faithfully before the piece is engraved.
- **Secondary (Studio Admin — `apps/admin`, `admin.tailtelier.com`):** Invited Tailtelier studio operators and artisans who review incoming orders and uploaded pet photos, share design proofs in per-order conversations, advance orders through fulfillment, attach shipment tracking, handle cancellations/refunds, and audit operational actions.

## Product Purpose

Tailtelier turns a customer's pet photo into a custom, solid-metal keepsake engraved and hand-finished to order.

- **Storefront (`apps/storefront`):** Lets customers browse four keepsake categories (Pet Collar Tags, Keychains, Necklaces, Bracelets), choose a metal finish (stainless steel or golden brass), upload a pet photo, select an order-level design experience (**Design with Us** vs. **Leave It to Us**), complete payment via Stripe Checkout, and return to a private email-gated order page to track progress, exchange messages/photos with the studio, and approve designs before crafting.
- **Studio Admin (`apps/admin`):** Gives studio staff an isolated operational workspace to filter and search orders, view customer photos, message customers with proof images, transition orders across the fulfillment lifecycle, record carrier tracking, process Stripe refunds on cancellation, manage account MFA/passkeys, and inspect an append-only audit trail.
- **Shared Core (`packages/shared`):** Keeps database schema/queries, order status lifecycle transitions, design-mode rules, photo storage helpers, transactional emails, and shared UI primitives aligned across both apps.

Success means customers feel emotionally cared for and confident in their keepsake design before crafting begins (or can effortlessly delegate to the studio), while studio staff fulfill custom orders with clear traceability and strict security separation.

## Positioning

Tailtelier pairs **collaborative pre-crafting proofing ("Design with Us")** — a private per-order studio conversation where customers review previews and refine engraving details before metal is cut, alongside an optional **"Leave It to Us"** fast path — with **heirloom-grade solid-metal craftsmanship and warm emotional storytelling** built for both everyday companionship and deeply personal memorial keepsakes.

## Operating Context

- **Architecture & Deployment:** npm workspaces monorepo (`apps/storefront`, `apps/admin`, `packages/shared`) built with Next.js 15 (App Router), React 19, TypeScript (strict), Emotion styled-components, Neon Postgres + Drizzle ORM, Stripe Checkout/Refunds, Vercel Blob storage, and Resend transactional emails. Storefront (`tailtelier.com`, dev port `4321`) and admin (`admin.tailtelier.com`, dev port `4322`) deploy as separate Vercel projects.
- **Launch State:** Pre-launch preview. The storefront currently displays a preview notice stating that Tailtelier is not taking real orders yet and checkout is for preview only.
- **Localization:** Storefront is localized via `next-intl` in English (`en`), Spanish (`es`), and Traditional Chinese (`zh-TW`). Studio admin is English-only and blocked from search indexing (`noindex, nofollow, noarchive`).
- **Asynchronous Collaboration:** Order conversations are asynchronous studio threads rather than live chat; customers return via confirmation email links or order-number + email lookup.
- **Admin Security:** Studio admin access is invite-only (provisioned via CLI allowlist) with Better Auth, mandatory MFA (TOTP 2FA and/or WebAuthn Passkeys), optional Google OAuth, strict per-request nonce CSP, and append-only audit logging.

## Capabilities and Constraints

- **Catalog:** Four keepsake types — Pet Collar Tags, Keychains, Necklaces, and Bracelets — in solid stainless steel and golden brass. Photo upload is required before adding a customized piece to the cart.
- **Order-level design mode (`packages/shared/src/orders/design-mode.ts`):** Applies to the entire order, never per line item. `preview` ("Design with Us") creates orders in `pending` status for studio proofing and customer confirmation; `skip` ("Leave It to Us") starts orders in `confirmed` status while still requiring studio review before production.
- **Order lifecycle (`packages/shared/src/orders/status.ts`):** `pending` → `confirmed` → `in_production` → `shipped` → `delivered`, with `cancelled` allowed from non-shipped states. Conversations close automatically on terminal states (`delivered`, `cancelled`).
- **Strict workspace isolation:** `apps/storefront` must never include admin routes, `adminRouter`, or admin auth secrets; `apps/admin` must never include Stripe webhook secrets or storefront order-access secrets.
- **Graceful degradation:** Stripe, Neon Postgres, Resend email, and Vercel Blob are all optional; both apps must boot and render cleanly when unconfigured, and email failures must never break order flows.
- **Styling boundary:** Component styling uses Emotion (`@emotion/styled`); `app/globals.css` in each app is reserved strictly for global tokens, resets, and base element defaults.
- **Open / undecided pre-launch items:** Final launch date, finalized retail pricing and shipping/cancellation policy details, final original brand/product photography, and live customer reviews are not yet finalized.

## Brand Commitments

- **Name & Presence:** Tailtelier (`tailtelier.com`, `hello@tailtelier.com`).
- **Voice & Tone:** Warm, unhurried, tactile, and respectful of grief — treating every piece as a lasting heirloom made for one specific pet rather than novelty merch or high-pressure e-commerce.
- **Core Terminology:** Refer to products as **keepsakes** (collar tags, keychains, necklaces, bracelets), preserve **Design with Us** / **Leave It to Us** for the proofing choice, and align order status labels with `packages/shared/src/orders/status.ts` and `apps/storefront/messages/`.
- **Existing Brand Mark:** `apps/storefront/public/logo.png` (standalone wordmark incorporating the brand name and "Handcrafted Pet Keepsakes" tagline) and app icons (`apps/storefront/app/icon.png`, `apps/admin/app/icon.png`).

## Evidence on Hand

- **Pre-launch status — no verified customer proof or final photography is on hand yet.** Do not treat existing placeholder copy or imagery as confirmed facts, and never fabricate testimonials, ratings, order volumes, artisan headcounts, shipping country counts, or press claims.
- **Placeholder assets currently in the repository (for pre-launch layout/preview only, awaiting original replacements):**
  - Temporary hero backgrounds: `apps/storefront/public/silvercut/hero-bg.jpg`, `apps/storefront/public/silvercut/hero-bg-mobile.jpg`
  - Placeholder product category galleries: `apps/storefront/public/collar-tags/`, `apps/storefront/public/keychains/`, `apps/storefront/public/necklaces/`, `apps/storefront/public/bracelets/`
  - Placeholder social proof, studio metrics, and sample testimonials in `apps/storefront/messages/{en,es,zh-TW}.json` and `apps/storefront/components/About.tsx` (ratings, keepsake/artisan/country counts, and sample reviews)
- **Confirmed technical & operational documentation:** `CLAUDE.md`, `docs/database.md`, `docs/deployment.md`, `docs/email.md`.

## Product Principles

1. **Proof before permanence:** Give pet parents confidence through collaborative pre-crafting review ("Design with Us") while offering an effortless delegated path ("Leave It to Us") when they want the studio to lead.
2. **Honor the bond, including grief:** Speak and behave with warmth, care, and unhurried craft — memorial keepsakes are central to the product, never an afterthought.
3. **Truth over pre-launch filler:** Distinguish real product capabilities from pre-launch placeholders and never invent social proof, studio scale, or final photography.
4. **One brand, strict boundaries:** Share product truth, lifecycle rules, and design language across storefront and admin while strictly isolating customer and studio routes, data, and credentials.
5. **Resilient across locales and environments:** Keep customer flows clear in `en`, `es`, and `zh-TW`, and preserve graceful degradation when external services are absent.

## Accessibility & Inclusion

- Customer storefront supports three locales (`en`, `es`, `zh-TW`) with localized copy, metadata, and descriptive `alt` text for product photography and customer-uploaded pet photos.
- Interactive storefront and admin surfaces maintain semantic HTML landmarks, descriptive ARIA labels (navigation, breadcrumbs, cart drawer, progress stepper, status badges, ratings), and keyboard-usable forms and modals.
