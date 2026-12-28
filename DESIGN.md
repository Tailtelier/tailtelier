---
name: Tailtelier
description: Two-world design system pairing the dark Geneva Salon customer storefront with the archival Registrar Ledger studio workbench.
colors:
  salon-obsidian: "#0f1012"
  salon-obsidian-elevated: "#14161a"
  salon-smoked-slate: "#191b1f"
  salon-card-charcoal: "#16181c"
  salon-platinum: "#f2f0ec"
  salon-silver-ash: "#a7a39b"
  salon-pewter-muted: "#7f7c75"
  salon-champagne: "#c9b896"
  salon-champagne-hover: "#d8c9aa"
  salon-champagne-ink: "#111214"
  salon-rhodium-line: "rgba(242, 240, 236, 0.13)"
  salon-rhodium-strong: "rgba(242, 240, 236, 0.24)"
  salon-steel: "#b7bec6"
  salon-brass: "#c9b27e"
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
  salon-display:
    fontFamily: "Inria Serif, Georgia, serif"
    fontSize: "clamp(2.15rem, 3.25vw, 2.95rem)"
    fontWeight: 400
    lineHeight: 1.04
    letterSpacing: "-0.02em"
  salon-headline:
    fontFamily: "Inria Serif, Georgia, serif"
    fontSize: "clamp(1.85rem, 3vw, 2.5rem)"
    fontWeight: 400
    lineHeight: 1.08
    letterSpacing: "-0.015em"
  salon-body:
    fontFamily: "Hanken Grotesk, system-ui, -apple-system, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.6
    letterSpacing: "0em"
  salon-mono:
    fontFamily: "JetBrains Mono, ui-monospace, SFMono-Regular, monospace"
    fontSize: "0.72rem"
    fontWeight: 500
    lineHeight: 1.3
    letterSpacing: "0.08em"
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
  salon-sm: "6px"
  salon-md: "10px"
  salon-lg: "14px"
  pill: "999px"
spacing:
  xs: "8px"
  sm: "12px"
  md: "16px"
  gutter: "24px"
  container-x: "28px"
  section-mobile: "64px"
  section: "96px"
components:
  salon-button-primary:
    backgroundColor: "{colors.salon-champagne}"
    textColor: "{colors.salon-champagne-ink}"
    rounded: "{rounded.pill}"
    padding: "11px 22px"
  salon-button-ghost:
    backgroundColor: "transparent"
    textColor: "{colors.salon-platinum}"
    rounded: "{rounded.pill}"
    padding: "11px 22px"
  salon-header:
    backgroundColor: "{colors.salon-obsidian}"
    textColor: "{colors.salon-platinum}"
    height: "56px"
    padding: "0 28px"
  salon-card:
    backgroundColor: "{colors.salon-card-charcoal}"
    textColor: "{colors.salon-platinum}"
    rounded: "{rounded.salon-md}"
    padding: "20px"
  salon-commission-dock:
    backgroundColor: "{colors.salon-obsidian-elevated}"
    textColor: "{colors.salon-platinum}"
    rounded: "{rounded.salon-lg}"
    padding: "10px 12px"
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

**Creative North Star: "The Salon Tray & The Registrar's Ledger"**

Tailtelier separates its customer storefront (`apps/storefront`) and internal workbench (`apps/admin`) into two sovereign visual worlds. The storefront uses the obsidian **Geneva Salon** ground so brushed stainless steel, golden brass, and real pet photography read like heirloom metalwork on velvet—never generic warm-cream templates or synthetic social proof.

Inside `apps/admin`, the **Registrar Ledger** shifts to high-contrast archival paper clarity: cool alabaster grounds, crisp white sheets, a persistent deep forest-ink left rail, and tabular monospace accession identifiers built for daily proofing and fulfillment triage. Shared primitives in `packages/shared` bind to `:root` custom properties so both apps keep independent surfaces.

**Key Characteristics:**
- **Two Sovereign Worlds:** Obsidian Geneva Salon (`apps/storefront`) paired with daylight archival Registrar Ledger (`apps/admin`).
- **Calibrated Material Accents:** Champagne (`#c9b896`) leads storefront actions; deep forest-ink (`#152822`) and ochre (`#c06c1e`) govern admin hierarchy.
- **Self-Hosted Typography:** All fonts load locally from `packages/shared/src/fonts/redesign/` under strict `font-src 'self'` CSP compliance.
- **Honest Craft Signals:** Inline 1.35px hairline SVGs, real studio photography, and explicit sample/pre-launch disclosures.

## Colors

Each surface uses a role-coded palette with crisp contrast on its native ground.

### Primary
- **Salon Champagne** (`#c9b896`, hover `#d8c9aa`, ink `#111214`): Storefront primary pills, proofing guides, active stage reticles, and focus rings.
- **Ledger Forest Ink** (`#152822`, hover `#1e3a31`, deep `#0e1c17`): Admin 236px left rail, primary actions, shipped badges, and focus outlines.

### Secondary
- **Ledger Ochre** (`#c06c1e`, tint `#fdf3e7`): Admin pending-proof alerts, Stage 01 nodes, and pending queue beacons.
- **Ledger Emerald** (`#1c5e3a`) & **Ledger Crimson** (`#a12c24`, tint `#fbeeed`): Delivered completion badges vs. cancelled/refunded states and destructive actions.
- **Salon Steel** (`#b7bec6`) & **Salon Brass** (`#c9b27e`): Storefront material swatches for brushed stainless steel and golden brass.

### Neutral
- **Salon Grounds & Inks:** Obsidian (`#0f1012`), Elevated (`#14161a`), Charcoal (`#16181c`), Smoked Slate (`#191b1f`); Platinum (`#f2f0ec`), Silver Ash (`#a7a39b`), Pewter (`#7f7c75`); Rhodium hairlines (`rgba(242, 240, 236, 0.13)` / `0.24`).
- **Ledger Grounds & Inks:** Alabaster (`#f3f4f1`), White (`#ffffff`), Sage Tint (`#e4ece7`), Hairline (`#d4dbd5`), Ink (`#14211c`), Soft Ink (`#52615a`).

### Named Rules
**The Two-World Sovereignty Rule.** Storefront (`apps/storefront`) stays strictly dark Geneva Salon (`#0f1012` / `#c9b896`) and Admin (`apps/admin`) stays strictly daylight Registrar Ledger (`#f3f4f1` / `#152822`); shared components consume `:root` variables rather than hardcoding either palette.

**The Registrar Triad Rule.** Inside `apps/admin`, status semantics map exclusively to ochre (awaiting proof), forest/sage/emerald (active and delivered), and crimson (cancelled/refunded)—never generic SaaS blue or purple pills.

## Typography

**Storefront Fonts:** Self-hosted `Inria Serif` (300/400/700, regular & italic), `Hanken Grotesk` (400–700), and `JetBrains Mono` (400–600).
**Admin Fonts:** Self-hosted `Public Sans` (100–900) and `JetBrains Mono` (100–800) with `tabular-nums`.

### Hierarchy
- **Salon Display** (`Inria Serif`, `400`, `clamp(2.15rem, 3.25vw, 2.95rem)`, `1.04`, `-0.02em`): Hero headline calibrated to two lines across `en`, `es`, and `zh-TW`.
- **Salon Headline** (`Inria Serif`, `400`, `clamp(1.85rem, 3vw, 2.5rem)`, `1.08`, `-0.015em`): Section and PDP titles standing without uppercase eyebrow kickers.
- **Salon Body** (`Hanken Grotesk`, `400`, `1rem`, `1.6`): Product prose, photo captions, quote attributions, and newsletter fineprint.
- **Salon Mono** (`JetBrains Mono`, `500`, `0.72rem`, `1.3`, `0.08em`): Prices, stage numbers (`01`–`04`), bag count (`[0]`), and collection index rules.
- **Ledger Heading / Body / Mono** (`Public Sans` `600` `1.35rem` / `400` `0.9rem`; `JetBrains Mono` `500` `0.78rem`): Workbench headers, semantic auth `<h1>` headings, tabular ledger rows, accession `#`, and timestamps.

### Named Rules
**The Tabular Mono Boundary Rule.** Reserve `JetBrains Mono` strictly for structured telemetry—prices, stage indices, accession numbers, counts, and timestamps—and set all prose captions, attributions, and helper text in `Hanken Grotesk` or `Public Sans`.

## Layout

- **Storefront:** `.container` caps at `1240px` (`28px` gutters, `18px` below `640px`). Sticky `56px` 3-column header collapses below `860px`. Hero scroll runway (`calc(min(100svh, 810px) + 340px)`) drives a 60fps damped `<canvas>` stage, `ChapterRail` (`50px` gap), and `LowerOverlay` (`minmax(368px, 27.6vw) auto minmax(112px, 1fr)`, collapsing at `1160px`, 2×2 mobile tabs below `720px` with `68px` bottom clearance).
- **Admin:** `AdminWorkbench` pairs a persistent `236px` sticky forest-ink rail (`>= 980px`) with an alabaster canvas (`max-width: 1180px`, `28px 32px 64px` padding), collapsing to a sticky horizontal top bar below `980px` (`20px 16px 48px` below `640px`).
- **Spacing Rhythm:** `8px`, `12px`, `16px`, `24px`, `28px`, `64px` (mobile sections), `96px` (desktop sections).

## Elevation & Depth

Both worlds rely on crisp `1px` hairlines and tonal stepping before shadows.

### Shadow Vocabulary
- **Salon Hover (`--shadow-sm`):** `0 12px 30px -16px rgba(0, 0, 0, 0.72)` — hovered primary pills.
- **Salon Overlay (`--shadow`):** `0 28px 60px -24px rgba(0, 0, 0, 0.85)` — cart drawer and floating dock.
- **Ledger Sheet (`--shadow-sm`):** `0 1px 3px rgba(20, 33, 28, 0.06), 0 1px 2px rgba(20, 33, 28, 0.04)` — resting order sheets.
- **Ledger Elevated (`--shadow`):** `0 12px 30px -18px rgba(20, 33, 28, 0.24)` — split auth panels.

### Named Rules
**The Hairline Before Shadow Rule.** Separate adjacent bands, cards, and rows with `1px` hairlines (`rgba(242, 240, 236, 0.13)` in Salon, `#d4dbd5` in Ledger) first, reserving shadows for overlays and hover lift.

## Shapes

- **Storefront:** Full pills (`999px`) for CTA buttons and segmented metal/mode toggles; `6px` small controls, `10px` cards, `14px` dock and frames.
- **Admin:** Crisp utilitarian corners (`4px` badges/panels/rails, `6px` buttons/inputs/sheets, `8px` auth wrapper).
- **Borders & Icons:** Uniform `1px` perimeter borders on rounded panels (never one-sided `border-left` accent bars); inline hairline `<svg>` icons (`strokeWidth="1.35"`–`1.5`) in `apps/storefront/components/ui/Icons.tsx`.

## Components

- **Salon Buttons (`salon-button-primary`, `salon-button-ghost`):** Champagne `#c9b896` pill (`#111214` text, hover `#d8c9aa` `-1px` lift, `2px` focus ring, `0.45` disabled opacity) and translucent rhodium-bordered ghost pill (`#c9b896` hover).
- **Salon Header & Pre-Launch Bar (`salon-header`):** Sticky `56px` obsidian glass bar (`Tailtelier`, centered links, `EN / ES / 繁中`, `Bag [0]`) paired with a single-line `42px` fixed bottom `PreviewNotice` hairline bar.
- **Hero Commission Dock (`salon-commission-dock`):** Two-tier dark dock (keepsake tabs without underlines + steel/brass & design-mode toggles + `Upload Pet Photo` CTA) beside the 4-step `ChapterRail` with a concentric champagne active reticle.
- **Salon Keepsake Cards (`salon-card`):** `#16181c` cards (`10px` radius, `1px` rhodium border) framing studio photography, title, concise description, monospace price, and hairline-arrow `Customize` link.
- **Registrar Rail & Queue Panel (`ledger-rail`):** `236px` `#152822` desktop rail (`Orders`/`Audit`/`Security` with `#e4ece7` active pill, honest `"Pending (this page)"` panel with uniform ochre border and `6px` beacon dot, operator MFA badge, `Sign out`).
- **Registrar Sheets & Actions (`ledger-sheet`, `ledger-button-primary`):** `#ffffff` `6px` ledger sheets (`#d4dbd5` border) with `#152822` primary buttons (`#1e3a31` hover) and semantic `<h1>` auth panels.
- **Inline 5-Node Fulfillment Rail (`ledger-fulfillment-rail`):** Compact row and expanded header progress rail (`Pending → Confirmed → Crafting → Shipped → Delivered`) encoded in the Registrar triad.
- **Order Status Badges (`ledger-status-pending`):** Shared `OrderStatusBadge` (`4px` radius, uppercase monospace) reading each app's `:root` status tokens.

## Do's and Don'ts

### Do:
- **Do** preserve the strict Two-World boundary: obsidian `#0f1012` + champagne `#c9b896` in `apps/storefront`, alabaster `#f3f4f1` + forest-ink `#152822` in `apps/admin`.
- **Do** colocate styles in Emotion `@emotion/styled` without component selectors (`${OtherComp}`), keeping `globals.css` to `:root` tokens and base defaults.
- **Do** load all fonts locally from `packages/shared/src/fonts/redesign/` via `next/font/local` to honor `font-src 'self'`.
- **Do** keep UI icons as consistent inline hairline SVGs (`strokeWidth="1.35"`–`1.5`) and guard motion with `@media (prefers-reduced-motion: reduce)`.
- **Do** verify `en`, `es`, and `zh-TW` layouts (2-line hero headline balance and zero `390px` horizontal overflow).

### Don't:
- **Don't** mix retired warm-cream/Fraunces tokens (`#f7f3ec`, `#fffdf9`, `#2b2620`) or generic SaaS blue/purple status pills into either app.
- **Don't** add uppercase eyebrow kickers above section `<h2>` headings, decorative `01 / KEEPSAKE` badges, or monospace on prose captions.
- **Don't** put a one-sided `border-left` accent bar on a rounded container—use uniform borders, tonal tints, or `6px` circular beacons.
- **Don't** invent testimonials, ratings, order counts, or turnaround promises; label illustrative proof previews and pre-launch status honestly.
- **Don't** add Tailwind CSS, external icon packs, or remote Google Fonts requests.
