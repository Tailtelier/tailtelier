---
version: 1
slug: "app-locale-page-tsx"
primary_target: "app/[locale]/page.tsx"
related_targets: ["app/[locale]/shop/page.tsx","app/[locale]/orders/page.tsx"]
---

# Tailtelier Customer Storefront

- **Scope:** Full customer storefront (`apps/storefront`, all localized routes in `en`, `es`, `zh-TW`: home, `/shop`, `/shop/[slug]`, `/orders`, `/checkout`, `/privacy`, `/terms`). Studio Admin (`apps/admin`) stays unchanged in Registrar Ledger.
- **Mode:** persuade (comp-led)
- **Approved Comp:** `.impeccable/mocks/decision/r1-pick-urushi.jpg`
- **Audience:** Everyday pet parents, memorial buyers honoring a pet who has passed, and gift-givers carrying a favorite phone photo
- **Job:** Feel genuinely welcomed and emotionally understood, see how one beloved pet photo is proofed with our studio and hand-finished into solid metal ("Design with Us" or "Leave It to Us"), choose keepsake and finish, and start a custom commission with quiet confidence
- **Proof & Constraints:** Real catalog photography in `apps/storefront/public/{collar-tags,keychains,necklaces,bracelets}/`; real prices ($49 Collar Tag, $44 Keychain, $69 Necklace, $59 Bracelet); pre-launch preview notice preserved; zero fabricated reviews, ratings, order counts, or studio claims; self-hosted fonts only (`font-src 'self'`); Emotion `@emotion/styled` (no Tailwind, no external icon packs, no component selectors)

## Direction contract

- **THESIS:** Tailtelier owns the heirloom paulownia wood & roasted-chestnut urushi keepsake box — lifting the lid to reveal a cherished pet portrait nestled beside hand-finished solid metal under warm evening lamplight — refusing both the cold obsidian watch-vault look and cute/generic warm-cream pet-shop templates.
- **OWN-WORLD:** Deep warm roasted-chestnut urushi lacquer ground (`#231712`), warm smoked walnut/chestnut inlays (`#2E1E17` / `#1B120E`), pale matte paulownia wood grain (`#E6D9C3`), luminous warm silk-ivory typography (`#F7F1E7`), burnished gold leaf (`#CE9E56`) reserved for primary CTAs, active controls, and proofing lines, and one muted cinnabar silk-cord seal (`#A64736`) marking the active scroll proofing stage; sculptural incised display serif paired with refined humanist sans and tabular monospace numerals.
- **STORY:** Visitors open straight onto the warm candlelit paulownia keepsake tray resting over dark chestnut lacquer, see the beloved dog's real photograph beside the hand-engraved solid-metal medallion with delicate gold-leaf contour proofing lines, scrub or click the 4-stage silk-cord rail (`01 Photo` · `02 Studio Proof` · `03 Engraving` · `04 Heirloom`), select keepsake, stainless steel or golden brass, and Design with Us / Leave It to Us inside the inlaid dock, and click Upload Pet Photo to commission.
- **FIRST VIEWPORT:** Slender dark roasted-chestnut navigation bar (`Tailtelier`, Keepsakes, Proofing, Track Order, EN/ES/繁中, Bag `[0]`) over a full-bleed warm candlelit paulownia-and-lacquer stage showing the angled open pale-wood box, lid resting top-left, woven silk ribbon handles, pet photograph, and solid-metal portrait medallion; right-margin vertical silk-cord rail with muted cinnabar knot lighting `02 Studio Proof` and `Scroll to inspect ↓`; lower-left silk-ivory display headline (`"Kept in metal, finished by hand."`) with concise emotional lead beside an inlaid chestnut-and-gold stacked commission dock (`Tags $49 · Keychains $44 · Necklaces $69 · Bracelets $59`, `Stainless Steel / Golden Brass`, `Design with Us / Leave It to Us`, gold-leaf `Upload Pet Photo` CTA); crisp gold bottom rule introducing `KEEPSAKE COLLECTION — EXPLORE EDITIONS` at the fold.
- **FORM:** Heirloom Wood & Lacquer (Kyoto Paulownia Keepsake Box & Roasted-Chestnut Urushi Atelier, grounded candidate #1 — Impeccable's Pick from Reroll 1, approved Option 1: Angled Open Kiri-Bako), seed:844319a4667a6d7f.
- **FINISH:** "unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance"
