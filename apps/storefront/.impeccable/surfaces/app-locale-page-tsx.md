---
version: 1
slug: "app-locale-page-tsx"
primary_target: "app/[locale]/page.tsx"
related_targets: ["app/[locale]/shop/page.tsx","app/[locale]/orders/page.tsx"]
---

# Tailtelier Customer Storefront

- **Scope:** Full customer storefront (`apps/storefront`, all localized routes in `en`, `es`, `zh-TW`: home, `/shop`, `/shop/[slug]`, `/orders`, `/checkout`, `/privacy`, `/terms`)
- **Mode:** persuade (comp-led)
- **Approved Comp:** `.impeccable/mocks/storefront-geneva-comp2.jpg`
- **Audience:** Everyday pet parents, memorial buyers honoring a pet who has passed, and gift-givers carrying a favorite phone photo
- **Job:** Understand how one pet photo becomes a hand-finished, deep-engraved solid-metal keepsake with collaborative pre-crafting proofing ("Design with Us") or studio-led craft ("Leave It to Us"), choose a keepsake and finish, upload a photo, and commission with confidence
- **Proof & Constraints:** Real catalog photography in `apps/storefront/public/{collar-tags,keychains,necklaces,bracelets}/`; real prices ($49 Collar Tag, $44 Keychain, $69 Necklace, $59 Bracelet); pre-launch preview notice preserved; zero fabricated reviews, ratings, order counts, or studio claims; self-hosted fonts only (`font-src 'self'`); Emotion `@emotion/styled` (no Tailwind, no external icon packs, no component selectors)

## Direction contract

- **THESIS:** Tailtelier owns the private luxury horology presentation tray — where one beloved pet photo is proofed and struck into permanent solid metal under dramatic raking studio light via a scroll-linked image sequence — refusing the warm-cream, Fraunces, brushed-brass DTC jewelry template and fabricated social-proof carousel.
- **OWN-WORLD:** Deep obsidian-anthracite salon ground (`#0F1012`), smoked-slate architectural plinths (`#191B1F`), platinum-white ink (`#F2F0EC`), whisper-thin rhodium hairlines (`rgba(242,240,236,0.14)`), and cool champagne-platinum highlights (`#C9B896`) reserved for active controls, scroll-progress node, and primary CTA; high-contrast luxury display serif (outside training-data defaults) paired with crisp geometric sans and tabular monospace sequence numerals; scroll-linked studio image sequence animation integrated into the full-bleed velvet presentation hero.
- **STORY:** Visitors immediately see an oversized hand-engraved solid-metal portrait medallion beside its original pet photograph on an angled obsidian velvet tray with translucent studio proofing lines, scroll or click through the 4-stage transformation sequence (01 Photo · 02 Studio Proof · 03 Engraving · 04 Heirloom), choose keepsake, metal, and Design with Us / Leave It to Us right in the floating dock, and click Upload Pet Photo to start their custom order.
- **FIRST VIEWPORT:** Whisper-thin obsidian top navigation bar (`Tailtelier`, Keepsakes, Proofing, Track Order, EN/ES/繁中, Bag) above a full-bleed raking-light velvet tray stage displaying the oversized split-metal pet medallion and source photograph; vertical hairline scroll-sequence chapter rail pinned along the right margin (01 Photo · 02 Studio Proof active · 03 Engraving · 04 Heirloom · Scroll to inspect ↓); large lower-left display headline ("Proofed before metal is cut.") beside an inline smoked-slate commission dock (Tags $49 / Keychains $44 / Necklaces $69 / Bracelets $59, Stainless Steel / Golden Brass, Design with Us / Leave It to Us, champagne-platinum Upload Pet Photo → CTA), with the top edge of THE SALON COLLECTION INDEX visible at the fold.
- **FORM:** Geneva Salon (Haute Horology Velvet Presentation Tray & Geneva Salon, grounded candidate #1 — Impeccable's Pick from reroll 1, approved comp option 2: Full-Bleed Cinematic Scrub Stage with right-edge scroll sequence rail), seed:177e2960cd0d2a53.
- **FINISH:** "unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance"
