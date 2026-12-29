---
name: Tailtelier
description: Two-world design system pairing the warm Paulownia & Urushi customer storefront with the archival Registrar Ledger studio workbench.
colors:
  urushi-chestnut: "#211510"
  urushi-deep: "#170e0a"
  urushi-elevated: "#281a14"
  urushi-soft: "#312018"
  urushi-card: "#2c1c15"
  urushi-ivory: "#f6efe4"
  urushi-warm-ivory: "#f2e5d3"
  urushi-warm-sand: "#c9b9a6"
  urushi-muted: "#a89580"
  kiri-paulownia: "#e6d9c3"
  kiri-slip: "#efe4d3"
  kiri-slip-header: "#e4d5be"
  urushi-gold-leaf: "#ce9e56"
  urushi-gold-hover: "#dbae69"
  urushi-gold-ink: "#1f120a"
  urushi-cinnabar: "#b8503d"
  urushi-line: "rgba(230, 217, 195, 0.16)"
  urushi-line-strong: "rgba(206, 158, 86, 0.34)"
  urushi-steel: "#c5c4be"
  urushi-brass: "#d4a762"
  ledger-alabaster: "#f3f4f1"
  ledger-sheet-white: "#ffffff"
  ledger-forest-ink: "#152822"
  ledger-forest-hover: "#1e3a31"
  ledger-forest-deep: "#0e1c17"
  ledger-sage-tint: "#e4ece7"
  ledger-hairline: "#d4dbd5"
  ledger-ink: "#14211c"
  ledger-ink-soft: "#52615a"
  ledger-ochre: "#c06c1e"
  ledger-ochre-tint: "#fdf3e7"
  ledger-crimson: "#a12c24"
  ledger-crimson-tint: "#fbeeed"
  ledger-emerald: "#1c5e3a"
typography:
  urushi-display:
    fontFamily: "Caladea, Georgia, serif"
    fontSize: "clamp(2.45rem, 4.15vw, 3.55rem)"
    fontWeight: 400
    lineHeight: 1.04
    letterSpacing: "-0.015em"
  urushi-headline:
    fontFamily: "Caladea, Georgia, serif"
    fontSize: "clamp(2rem, 3.6vw, 2.9rem)"
    fontWeight: 400
    lineHeight: 1.08
    letterSpacing: "-0.015em"
  urushi-body:
    fontFamily: "Hanken Grotesk, system-ui, -apple-system, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.6
    letterSpacing: "0em"
  urushi-mono:
    fontFamily: "JetBrains Mono, ui-monospace, SFMono-Regular, monospace"
    fontSize: "0.72rem"
    fontWeight: 500
    lineHeight: 1.3
    letterSpacing: "0.1em"
  ledger-heading:
    fontFamily: "Public Sans, system-ui, -apple-system, sans-serif"
    fontSize: "1.35rem"
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: "-0.02em"
  ledger-body:
    fontFamily: "Public Sans, system-ui, -apple-system, sans-serif"
    fontSize: "0.9rem"
    fontWeight: 400
    lineHeight: 1.55
    letterSpacing: "0em"
  ledger-mono:
    fontFamily: "JetBrains Mono, ui-monospace, SFMono-Regular, Menlo, monospace"
    fontSize: "0.78rem"
    fontWeight: 500
    lineHeight: 1.3
    letterSpacing: "0.04em"
rounded:
  ledger-sm: "4px"
  ledger-md: "6px"
  urushi-sm: "6px"
  urushi-btn: "7px"
  urushi-md: "10px"
  urushi-dock: "11px"
  urushi-lg: "14px"
spacing:
  xs: "8px"
  sm: "12px"
  md: "16px"
  gutter: "24px"
  container-x: "28px"
  section-mobile: "64px"
  section: "96px"
components:
  urushi-button-primary:
    backgroundColor: "{colors.urushi-gold-leaf}"
    textColor: "{colors.urushi-gold-ink}"
    rounded: "{rounded.urushi-btn}"
    padding: "12px 24px"
  urushi-button-ghost:
    backgroundColor: "transparent"
    textColor: "{colors.urushi-ivory}"
    rounded: "{rounded.urushi-btn}"
    padding: "11px 22px"
  urushi-header:
    backgroundColor: "{colors.urushi-chestnut}"
    textColor: "{colors.urushi-warm-ivory}"
    height: "56px"
    padding: "0 28px"
  urushi-card:
    backgroundColor: "{colors.urushi-card}"
    textColor: "{colors.urushi-ivory}"
    rounded: "{rounded.urushi-md}"
    padding: "18px"
  urushi-commission-dock:
    backgroundColor: "{colors.urushi-chestnut}"
    textColor: "{colors.urushi-warm-ivory}"
    rounded: "{rounded.urushi-dock}"
    padding: "11px 12px"
  urushi-proofing-slip:
    backgroundColor: "{colors.kiri-slip}"
    textColor: "{colors.urushi-chestnut}"
    rounded: "{rounded.urushi-md}"
    padding: "16px 18px"
  ledger-rail:
    backgroundColor: "{colors.ledger-forest-ink}"
    textColor: "{colors.ledger-alabaster}"
    width: "236px"
    padding: "22px 16px 20px"
  ledger-button-primary:
    backgroundColor: "{colors.ledger-forest-ink}"
    textColor: "{colors.ledger-alabaster}"
    rounded: "{rounded.ledger-md}"
    padding: "10px 16px"
  ledger-sheet:
    backgroundColor: "{colors.ledger-sheet-white}"
    textColor: "{colors.ledger-ink}"
    rounded: "{rounded.ledger-md}"
    padding: "20px"
  ledger-fulfillment-rail:
    backgroundColor: "{colors.ledger-sheet-white}"
    textColor: "{colors.ledger-ink}"
    rounded: "{rounded.ledger-sm}"
    padding: "10px 14px"
  ledger-status-pending:
    backgroundColor: "{colors.ledger-ochre-tint}"
    textColor: "{colors.ledger-ochre}"
    rounded: "{rounded.ledger-sm}"
    padding: "3px 8px"
---

# Design System: Tailtelier

## Overview

**Creative North Star: "The Heirloom Kiri-Bako & The Registrar's Ledger"**

Tailtelier separates its customer storefront (`apps/storefront`) and internal workbench (`apps/admin`) into two sovereign visual worlds. The storefront inhabits **Paulownia & Urushi**—candlelit roasted-chestnut lacquer grounds (`#211510`) paired with pale paulownia wood (`#e6d9c3` / `#efe4d3`), burnished gold-leaf inlays (`#ce9e56`), and cinnabar silk seal accents (`#b8503d`). Real pet photography and solid-metal keepsakes sit inside an open kiri-bako keepsake box so both everyday pet parents and memorial buyers feel quietly cared for, never greeted by cold obsidian minimalism or cutesy pet-shop clichés.

Inside `apps/admin`, the **Registrar Ledger** keeps high-contrast archival paper clarity: cool alabaster grounds, crisp white sheets, a persistent deep forest-ink left rail, and tabular monospace accession identifiers built for daily proofing and fulfillment triage. Shared primitives in `packages/shared` bind to `:root` custom properties so both apps keep independent surfaces.

**Key Characteristics:**
- **Two Sovereign Worlds:** Warm roasted-chestnut Paulownia & Urushi (`apps/storefront`) paired with daylight archival Registrar Ledger (`apps/admin`).
- **Tactile Heirloom Materiality:** Burnished gold leaf (`#ce9e56`), inlaid pale paulownia wood slips (`#efe4d3`), and cinnabar silk seal marks (`#b8503d`) guide storefront warmth; deep forest-ink (`#152822`) and ochre (`#c06c1e`) govern admin hierarchy.
- **Self-Hosted Typography:** All fonts load locally from `packages/shared/src/fonts/redesign/` under strict `font-src 'self'` CSP compliance (`Caladea`, `Hanken Grotesk`, `Public Sans`, `JetBrains Mono`).
- **Honest Craft Signals:** Inline 1.35px hairline SVGs, braided mizuhiki cord knot progress markers, real studio photography, and explicit sample/pre-launch disclosures.

## Colors

Each surface uses a role-coded palette with crisp contrast on its native ground.

### Primary
- **Urushi Gold Leaf** (`#ce9e56`, hover `#dbae69`, ink `#1f120a`): Storefront primary rectangular buttons, active metal selectors, proofing halo guides, and focus rings.
- **Ledger Forest Ink** (`#152822`, hover `#1e3a31`, deep `#0e1c17`): Admin 236px left rail, primary actions, shipped badges, and focus outlines.

### Secondary
- **Cinnabar Silk Seal** (`#b8503d`): Storefront active hero mizuhiki knot, mobile stage beacon, Process step `03` proofing milestone dot, inline preview marker, and approved proof seal on pale paulownia.
- **Kiri Paulownia Wood** (`#e6d9c3`, slip `#efe4d3`, header `#e4d5be`): Light inlaid wood surface used below the fold for the proofing correspondence slip and studio quote plaque with deep chestnut (`#211510`) ink.
- **Urushi Steel** (`#c5c4be`) & **Urushi Brass** (`#d4a762`): Storefront material references for brushed stainless steel and golden brass.
- **Ledger Ochre** (`#c06c1e`, tint `#fdf3e7`): Admin pending-proof alerts, Stage 01 nodes, and pending queue beacons.
- **Ledger Emerald** (`#1c5e3a`) & **Ledger Crimson** (`#a12c24`, tint `#fbeeed`): Delivered completion badges vs. cancelled/refunded states and destructive actions.

### Neutral
- **Urushi Grounds & Inks:** Roasted Chestnut (`#211510`), Deep Lacquer (`#170e0a`), Elevated Walnut (`#281a14`), Card Timber (`#2c1c15`), Soft Lacquer (`#312018`); Silk Ivory (`#f6efe4`), Warm Hero Ivory (`#f2e5d3`), Warm Sand (`#c9b9a6`), Muted Wood (`#a89580`); Kiri Hairline (`rgba(230, 217, 195, 0.16)`) and Gold Hairline (`rgba(206, 158, 86, 0.34)`).
- **Ledger Grounds & Inks:** Alabaster (`#f3f4f1`), White (`#ffffff`), Sage Tint (`#e4ece7`), Hairline (`#d4dbd5`), Ink (`#14211c`), Soft Ink (`#52615a`).

### Named Rules
**The Two-World Sovereignty Rule.** Storefront (`apps/storefront`) stays strictly warm Paulownia & Urushi (`#211510` / `#ce9e56` / `#efe4d3` / `#b8503d`) and Admin (`apps/admin`) stays strictly daylight Registrar Ledger (`#f3f4f1` / `#152822`); shared components consume `:root` variables rather than hardcoding either palette.

**The Cinnabar Seal Restraint Rule.** Reserve cinnabar (`#b8503d`) exclusively for craft milestone markers—the hero active mizuhiki knot, mobile stage indicator, proofing approval seal, and studio plaque mark—never as a primary button fill or generic error red.

**The Registrar Triad Rule.** Inside `apps/admin`, status semantics map exclusively to ochre (awaiting proof), forest/sage/emerald (active and delivered), and crimson (cancelled/refunded)—never generic SaaS blue or purple pills.

## Typography

**Storefront Fonts:** Self-hosted `Caladea` (400/700, regular & italic—set at regular `400` across headings and editorial prices), `Hanken Grotesk` (400–700), and `JetBrains Mono` (400–600).
**Admin Fonts:** Self-hosted `Public Sans` (100–900) and `JetBrains Mono` (100–800) with `tabular-nums`.

### Hierarchy
- **Urushi Display** (`Caladea`, `400`, `clamp(2.45rem, 4.15vw, 3.55rem)`, `1.04`, `-0.015em`): Hero display statement calibrated to two warm lines across `en`, `es`, and `zh-TW`.
- **Urushi Headline** (`Caladea`, `400`, `clamp(2rem, 3.6vw, 2.9rem)`, `1.08`, `-0.015em`): Section, PDP, cart, and order-lookup titles standing cleanly without uppercase eyebrow kickers.
- **Urushi Body** (`Hanken Grotesk`, `400`, `1rem`, `1.6`): Product prose, proofing dialogue, captions, attributions, and pre-launch reassurance.
- **Urushi Mono** (`JetBrains Mono`, `500`, `0.72rem`, `1.3`, `0.1em`): Prices, stage indices (`01`–`04`), bag count (`[0]`), and collection index rules.
- **Ledger Heading / Body / Mono** (`Public Sans` `600` `1.35rem` / `400` `0.9rem`; `JetBrains Mono` `500` `0.78rem`): Workbench headers, semantic auth `<h1>` headings, tabular ledger rows, accession `#`, and timestamps.

### Named Rules
**The Sculptural Regular Serif Rule.** Keep `Caladea` headings, quotes, and serif prices at `font-weight: 400` across every storefront route so letterforms stay warm and chiselled rather than heavy.

**The Tabular Mono Boundary Rule.** Reserve `JetBrains Mono` strictly for structured telemetry—prices, stage indices, accession numbers, counts, and timestamps—and set all prose captions, attributions, and helper text in `Hanken Grotesk` or `Public Sans`.

## Layout

- **Storefront:** `.container` caps at `1240px` (`28px` gutters, `18px` below `640px`). Sticky `56px` 3-column header (`clamp(24px, 4.9vw, 66px)` desktop inset aligned flush with the hero) collapses below `860px`. Hero scroll runway (`+1900px` desktop, `+1650px` below `720px`) pins a full-bleed damped `<canvas>` Paulownia & Urushi studio tray stage (`clamp(600px, calc(100svh - 56px), 980px)` desktop; full-screen `calc(100svh - 56px)` on mobile with edge-to-edge warm espresso-chestnut velvet and a gliding pet photo print) backed by pixel-matched `<picture>` resting plates (`kiri-hero-fallback.jpg` / `kiri-hero-mobile-fallback.jpg`) for zero first-load flicker, pacing a split Brass/Steel Stage `02` proof, weighted 360° 3D solid-metal coin turn (14-slice machined rim + brushed reverse), and counter-curved orbital twin parting alongside `ChapterRail` (vertical desktop mizuhiki rail / top-pinned horizontal mobile silk progress filament), `LowerOverlay` (expanding into a compact `7px`-radius mobile action bar + collapsible options sheet below `720px`), and `44px` desktop `CollectionBar`. Inline `PreviewNotice` sits in normal document flow below `<Hero />` on `/` and directly beneath `<Header />` on inner routes.
- **Admin:** `AdminWorkbench` pairs a persistent `236px` sticky forest-ink rail (`>= 980px`) with an alabaster canvas (`max-width: 1180px`, `28px 32px 64px` padding), collapsing to a sticky horizontal top bar below `980px` (`20px 16px 48px` below `640px`).
- **Spacing Rhythm:** `8px`, `12px`, `16px`, `24px`, `28px`, `64px` (mobile sections), `96px` (desktop sections).

## Elevation & Depth

Both worlds rely on crisp `1px` hairlines and warm tonal stepping (dark urushi lacquer vs. inlaid pale paulownia wood) before shadows.

### Shadow Vocabulary
- **Urushi Hover (`--shadow-sm`):** `0 12px 30px -16px rgba(10, 5, 2, 0.68)` — hovered gold-leaf buttons and inlaid pale paulownia proofing slip.
- **Urushi Overlay (`--shadow`):** `0 28px 60px -24px rgba(10, 5, 2, 0.84)` — floating hero commission dock, locale menu, and cart drawer.
- **Ledger Sheet (`--shadow-sm`):** `0 1px 3px rgba(20, 33, 28, 0.06), 0 1px 2px rgba(20, 33, 28, 0.04)` — resting white admin order sheets.
- **Ledger Elevated (`--shadow`):** `0 12px 30px -18px rgba(20, 33, 28, 0.24)` — elevated admin authentication split panel and modal dialogs.

### Named Rules
**The Hairline Before Shadow Rule.** Separate adjacent bands, cards, and correspondence rows with `1px` hairlines (`rgba(230, 217, 195, 0.16)` or `rgba(206, 158, 86, 0.34)` in Urushi, `#d4dbd5` in Ledger) first, reserving shadows for overlays and inlaid wood slips.

## Shapes

- **Storefront:** Lacquer-box corners instead of pills—`7px` primary/ghost buttons and PDP metal chips (`--btn-radius`), `6px` inner controls, `10px` cards, upload dropzone, design-mode selectors, and inlaid paulownia slips, `11px` commission dock frame, and `14px` large studio frames.
- **Admin:** Crisp utilitarian corners (`4px` badges/panels/rails, `6px` buttons/inputs/sheets, `8px` auth wrapper).
- **Borders & Icons:** Uniform `1px` perimeter borders on rounded containers (never one-sided `border-left` accent bars on rounded boxes); inline hairline `<svg>` icons (`strokeWidth="1.35"`–`1.6`) plus the braided `MizuhikiKnotIcon` in `apps/storefront/components/ui/Icons.tsx`.

## Components

- **Urushi Buttons (`urushi-button-primary`, `urushi-button-ghost`):** Burnished gold-leaf `#ce9e56` rectangular button (`7px` radius, `#1f120a` ink, hover `#dbae69` `-1px` lift, `2px` focus ring, `0.45` disabled opacity) and translucent ivory-bordered ghost button (`#ce9e56` hover).
- **Urushi Header & Inline Preview Ribbon (`urushi-header`):** Sticky `56px` translucent roasted-chestnut bar (`Tailtelier` in `Caladea 400`, centered links, `EN / ES / 繁中`, `Bag [0]`) paired with an inline document-flow `PreviewNotice` studio band (`#170e0a` ground, cinnabar dot, full wrapped copy on mobile and desktop).
- **Hero Commission Dock (`urushi-commission-dock`):** Quiet translucent chestnut dock (`11px` radius, `rgba(206, 158, 86, 0.30)` hairline) stacking keepsake tabs (recessed vertical dividers + subtle gold bottom hairline on active), slash-separated metal/design-mode toggles (gold outline reserved for active metal finish, soft ivory highlight for design mode), and full-width `38px` `Upload Pet Photo` CTA alongside the right-margin `ChapterRail` with its braided cinnabar `MizuhikiKnotIcon`.
- **Inlaid Pale Paulownia Proofing Slip & Quote Plaque (`urushi-proofing-slip`):** `#efe4d3` paulownia wood panels with `#211510` ink, flat hairline-separated correspondence rows (zero nested chat bubble boxes), single-line `Illustrative proof thread preview` stamp, and `#b8503d` cinnabar approval seal.
- **Urushi Keepsake Cards (`urushi-card`):** `#2c1c15` cards (`10px` radius, `1px` kiri hairline border) framing studio photography, `Caladea 400` title, concise copy, monospace starting price, and hairline-arrow `Customize` link.
- **Registrar Rail & Queue Panel (`ledger-rail`):** `236px` `#152822` desktop rail (`Orders`/`Audit`/`Security` with `#e4ece7` active pill, honest `"Pending (this page)"` panel with uniform ochre border and `6px` beacon dot, operator MFA badge, `Sign out`).
- **Registrar Sheets & Actions (`ledger-sheet`, `ledger-button-primary`):** `#ffffff` `6px` ledger sheets (`#d4dbd5` border) with `#152822` primary buttons (`#1e3a31` hover) and semantic `<h1>` auth panels.
- **Inline 5-Node Fulfillment Rail (`ledger-fulfillment-rail`):** Compact row and expanded header progress rail (`Pending → Confirmed → Crafting → Shipped → Delivered`) encoded in the Registrar triad.
- **Order Status Badges (`ledger-status-pending`):** Shared `OrderStatusBadge` (`4px` radius, uppercase monospace) reading each app's `:root` status tokens.

## Do's and Don'ts

### Do:
- **Do** preserve the strict Two-World boundary: warm roasted-chestnut Paulownia & Urushi (`#211510`, `#ce9e56`, `#efe4d3`, `#b8503d`) in `apps/storefront`, daylight alabaster Registrar Ledger (`#f3f4f1`, `#152822`) in `apps/admin`.
- **Do** colocate styles in Emotion `@emotion/styled` without component selectors (`${OtherComp}`), keeping `globals.css` to `:root` tokens and base defaults.
- **Do** load all fonts locally from `packages/shared/src/fonts/redesign/` via `next/font/local` to honor `font-src 'self'`, keeping `Caladea` headings at `font-weight: 400`.
- **Do** keep UI icons as consistent inline hairline SVGs (`strokeWidth="1.35"`–`1.6`) and guard canvas/scroll motion with `@media (prefers-reduced-motion: reduce)`.
- **Do** verify `en`, `es`, and `zh-TW` layouts (untruncated dock controls, balanced 2-line hero headline, readable wrapped inline preview notice, and zero `390px` horizontal overflow).

### Don't:
- **Don't** mix retired cold Geneva Salon obsidian tokens (`#0f1012`, `#14161a`, `#c9b896`, `Inria Serif`, `999px` pill CTAs) or generic SaaS blue/purple status pills into either app.
- **Don't** add uppercase eyebrow kickers above section `<h2>` headings, decorative `01 / KEEPSAKE` badges, nested rounded cards inside correspondence panels, or monospace on prose captions.
- **Don't** put a one-sided `border-left` accent bar on a rounded container—use uniform borders, tonal inlays, or `6px` circular seals.
- **Don't** invent testimonials, ratings, order counts, or turnaround promises; label illustrative proof previews and pre-launch status honestly.
- **Don't** add Tailwind CSS, external icon packs, or remote Google Fonts requests.
