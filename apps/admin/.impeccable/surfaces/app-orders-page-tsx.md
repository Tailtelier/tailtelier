---
version: 1
slug: "app-orders-page-tsx"
primary_target: "app/orders/page.tsx"
related_targets: ["app/orders/[id]/page.tsx","app/audit/page.tsx","app/security/page.tsx"]
---

# Tailtelier Studio Admin Workbench

- **Scope:** Isolated internal studio operations app (`apps/admin`: `/orders`, `/orders/[id]`, `/audit`, `/security`, `/login`, `/mfa-setup`, `/reset-password`)
- **Mode:** operate (code-led)
- **Audience:** Invited Tailtelier studio operators and artisans fulfilling custom photo-to-metal commissions daily
- **Job:** Triage incoming orders and proof-waiting threads, inspect uploaded pet photos, exchange proof previews with customers, advance lifecycle states, enter carrier tracking, issue Stripe refunds safely, manage MFA/passkeys, and audit immutable studio actions
- **Proof & Constraints:** Strict workspace isolation from storefront secrets/routes; standard accessible web controls (sortable tables, filter tabs, search, forms, modals); graceful degradation when DB/Stripe/Resend/Blob absent; self-hosted fonts only (`font-src 'self'`); Emotion `@emotion/styled`; English-only with `noindex, nofollow, noarchive`

## Direction contract

- **THESIS:** Studio Admin owns the calm, mistake-proof precision of a museum registrar's accession ledger — tracking every one-of-one pet portrait commission across five explicit lifecycle nodes — refusing generic grey SaaS CRUD shells and refusing to recycle the customer storefront's skin.
- **OWN-WORLD:** Cool archival alabaster workspace (`#F3F4F1`), pure crisp white ledger sheets (`#FFFFFF`), deep registrar forest-ink navigation rail (`#152822`), muted sage active selection tint (`#E4ECE7`), crisp hairline borders (`#D4DBD5`), calibrated semantic status tones (ochre pending-proof, deep forest active stages, crimson cancelled/refunded), sharp neo-grotesk UI type paired with tabular monospace accession IDs and inline 5-node fulfillment progress rails.
- **STORY:** Operators immediately spot proof-waiting commissions via the left rail badge and amber first-node highlight, filter by lifecycle stage or search by order ref/email, trace every order's exact position on its 5-node progress rail, and open any order to inspect pet photos, message proofs, transition status, attach tracking, or audit staff actions.
- **FIRST VIEWPORT:** Persistent 236px deep forest-ink left navigation rail (Orders Ledger with live count, Audit Trail, Security & MFA, Sign Out, Proofing Queue card, authenticated operator MFA posture) beside an alabaster workbench header with lifecycle legend, crisp filter-tab + search toolbar, and a full-width tabular Orders Accession Ledger displaying inline pet thumbnails, 5-node fulfillment progress rails, Design with Us / Leave It to Us tags, notes, and totals.
- **FORM:** Registrar Ledger (Museum Registrar Accession Catalog, grounded candidate #1 — Impeccable's Pick), seed:1f954e876c69c891.
- **FINISH:** "unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance"
