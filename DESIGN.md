---
name: Tailtelier
description: Two-world design system pairing the Warm Parchment & Espresso Atelier customer storefront with the archival Registrar Ledger studio workbench.
colors:
  salon-parchment: "#f7f3ec"
  salon-alabaster: "#fffdf9"
  salon-gallery-white: "#ffffff"
  salon-linen-hover: "#f4efe6"
  salon-espresso-ink: "#2b2620"
  salon-espresso-hover: "#1d1914"
  salon-espresso-stage: "#1b1713"
  salon-espresso-end: "#3a3229"
  salon-umber-soft: "#6b6256"
  salon-umber-muted: "#756b5e"
  salon-gold: "#b08d57"
  salon-gold-deep: "#8a6d3f"
  salon-gold-hover: "#735933"
  salon-champagne-gold: "#d4b786"
  salon-parchment-line: "#e6ddcf"
  salon-parchment-strong: "#d4c6b2"
  salon-steel: "#9aa2a6"
  salon-brass: "#b08d57"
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
    backgroundColor: "{colors.salon-espresso-ink}"
    textColor: "{colors.salon-alabaster}"
    rounded: "{rounded.pill}"
    padding: "11px 22px"
  salon-button-ghost:
    backgroundColor: "transparent"
    textColor: "{colors.salon-espresso-ink}"
    rounded: "{rounded.pill}"
    padding: "11px 22px"
  salon-header:
    backgroundColor: "{colors.salon-alabaster}"
    textColor: "{colors.salon-espresso-ink}"
    height: "56px"
    padding: "0 28px"
  salon-card:
    backgroundColor: "{colors.salon-gallery-white}"
    textColor: "{colors.salon-espresso-ink}"
    rounded: "{rounded.salon-md}"
    padding: "14px"
  salon-commission-dock:
    backgroundColor: "{colors.salon-alabaster}"
    textColor: "{colors.salon-espresso-ink}"
    rounded: "{rounded.salon-lg}"
    padding: "9px 11px"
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

**Creative North Star: "The Sunlit Atelier & The Registrar's Ledger"**

Tailtelier separates its customer storefront (`apps/storefront`) and internal workbench (`apps/admin`) into two sovereign visual worlds. The storefront uses `main`'s warm sunlit **Parchment & Espresso Atelier** palette (`#f7f3ec` parchment linen, `#fffdf9` alabaster, `#ffffff` gallery cards, `#2b2620` warm espresso ink, and `#b08d57` / `#8a6d3f` antiqued gold) end-to-end—opening on a sunlit oatmeal-parchment suede and hand-stitched espresso leather jeweler's presentation tray for the interactive 3D medallion hero, flowing through alternating `#f7f3ec` / `#fffdf9` gallery bands, and anchoring at the foot with `main`'s dark warm-espresso newsletter card (`#2b2620` -> `#3a3229`).

Inside `apps/admin`, the **Registrar Ledger** maintains high-contrast archival paper clarity: cool alabaster grounds, crisp white sheets, a persistent deep forest-ink left rail, and tabular monospace accession identifiers built for daily proofing and fulfillment triage. Shared primitives in `packages/shared` bind to `:root` custom properties so both apps keep independent surfaces.

**Key Characteristics:**
- **Two Sovereign Worlds:** Warm Parchment & Espresso Atelier (`apps/storefront`) paired with daylight archival Registrar Ledger (`apps/admin`).
- **Calibrated Material Accents:** Espresso ink (`#2b2620`) anchors storefront primary CTAs while burnished gold (`#8a6d3f`) and antiqued gold (`#b08d57`) lead links, proofing drafting lines, halos, and hairlines; satin champagne-gold (`#d4b786`) illuminates the closing espresso CTA band; deep forest-ink (`#152822`) and ochre (`#c06c1e`) govern admin hierarchy.
- **Self-Hosted Typography:** All fonts load locally from `packages/shared/src/fonts/redesign/` under strict `font-src 'self'` CSP compliance.
- **Honest Craft Signals:** Inline 1.35px hairline SVGs, real studio photography, and explicit sample/pre-launch disclosures.

## Colors

Each surface uses a role-coded palette with crisp WCAG AA/AAA contrast on its native ground.

### Primary
- **Salon Espresso Ink** (`#2b2620`, hover `#1d1914`, ink `#fffdf9`): Primary storefront buttons (including Hero `Upload Pet Photo`), selected metal chips, customer chat bubbles, and main editorial typography (13.7:1 on `#f7f3ec`, 15.1:1 on `#ffffff`).
- **Salon Antiqued & Burnished Gold** (`#b08d57` decorative borders/halos/dots, `#8a6d3f` text/links/caliper lines at >=4.5:1 AA on parchment and white, `#735933` hover): Storefront accents, active borders, step numerals, and focus rings.
- **Salon Champagne Gold** (`#d4b786`, hover `#e2c89c`, ink `#231e18` at 8.4:1): Primary newsletter pill on the dark warm-espresso closing CTA card (`#2b2620` -> `#3a3229`).
- **Ledger Forest Ink** (`#152822`, hover `#1e3a31`, deep `#0e1c17`): Admin 236px left rail, primary actions, shipped badges, and focus outlines.

### Secondary
- **Ledger Ochre** (`#c06c1e`, tint `#fdf3e7`): Admin pending-proof alerts, Stage 01 nodes, and pending queue beacons.
- **Ledger Emerald** (`#1c5e3a`) & **Ledger Crimson** (`#a12c24`, tint `#fbeeed`): Delivered completion badges vs. cancelled/refunded states and destructive actions.
- **Salon Steel** (`#9aa2a6`) & **Salon Brass** (`#b08d57`): Storefront material swatches for brushed stainless steel and golden brass.

### Neutral
- **Salon Grounds & Inks:** Parchment (`#f7f3ec`), Alabaster (`#fffdf9`), Gallery White (`#ffffff`), Linen Hover (`#f4efe6`); Espresso Ink (`#2b2620`), Warm Umber (`#6b6256`), Muted Umber (`#756b5e`); Warm Hairlines (`#e6ddcf` / `#d4c6b2`).
- **Salon Espresso Anchor Card:** Espresso Card (`#2b2620` -> `#3a3229`), Parchment Cream (`#f7f3ec`), Warm Sand (`#dfd6c7`), Muted Sand (`#c7baa6`).
- **Ledger Grounds & Inks:** Alabaster (`#f3f4f1`), White (`#ffffff`), Sage Tint (`#e4ece7`), Hairline (`#d4dbd5`), Ink (`#14211c`), Soft Ink (`#52615a`).

### Named Rules
**The Two-World Sovereignty Rule.** Storefront (`apps/storefront`) uses Warm Parchment & Espresso Atelier (`#f7f3ec` / `#fffdf9` / `#2b2620` / `#b08d57` with a sunlit oatmeal-suede & espresso-leather Hero tray and dark espresso closing CTA card) and Admin (`apps/admin`) stays strictly daylight Registrar Ledger (`#f3f4f1` / `#152822`); shared components consume `:root` variables rather than hardcoding either palette.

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

- **Storefront:** `.container` caps at `1240px` (`28px` gutters, `18px` below `640px`). Sticky `56px` 3-column frosted alabaster header collapses below `860px`. Extended sticky Hero scroll runway (`+2300px` desktop, `+1750px` mobile) opens on a quiet sunlit `#f7f3ec` parchment plinth with an italic `Inria Serif` accent heading and drives a 60fps damped HiDPI `<canvas>` (pre-decoded `ImageBitmap` layers) through `01 ENGRAVE` (serpentine MOPA fiber-laser pinpoint beam with micro-flicker, restrained ember flecks, and razor-sharp 2× relief masking), `02 CUT` (analytical perimeter & eyelet kerf tracing with clean offcut separation), and `03 POLISH` (anisotropic satin-mirror studio sheen sweep), paired with a boundary-synced `JetBrains Mono` step rail and single hairline progress rule. After polishing, the disc settles gracefully as the other three 1600–1920px Retina keepsakes softly fade and glide into a generous 65–75% stage-width constellation (`01 Collar Tag $49` with `Front / Reverse` 3D turn, `02 Keychain $44`, `03 Necklace $69`, `04 Bracelet $59`) with studio contact shadows, whisper-quiet hairline pins, `1.9x–2.0x` center-focus selection zoom, `27%` blurred dimming on inactive pieces, and an instantaneously preloaded Stainless Steel / Golden Brass toggle carried through to `#shop`.
- **Admin:** `AdminWorkbench` pairs a persistent `236px` sticky forest-ink rail (`>= 980px`) with an alabaster canvas (`max-width: 1180px`, `28px 32px 64px` padding), collapsing to a sticky horizontal top bar below `980px` (`20px 16px 48px` below `640px`).
- **Spacing Rhythm:** `8px`, `12px`, `16px`, `24px`, `28px`, `64px` (mobile sections), `96px` (desktop sections).

## Elevation & Depth

Both worlds rely on crisp `1px` hairlines and tonal stepping before shadows.

### Shadow Vocabulary
- **Salon Hover (`--shadow-sm`):** `0 8px 24px -16px rgba(43, 38, 32, 0.34)` — hovered primary pills, resting photo panels, and order forms.
- **Salon Overlay (`--shadow`):** `0 18px 40px -24px rgba(43, 38, 32, 0.38)` — hovered keepsake cards, gallery frames, and cart drawer.
- **Ledger Sheet (`--shadow-sm`):** `0 1px 3px rgba(20, 33, 28, 0.06), 0 1px 2px rgba(20, 33, 28, 0.04)` — resting order sheets.
- **Ledger Elevated (`--shadow`):** `0 12px 30px -18px rgba(20, 33, 28, 0.24)` — split auth panels.

### Named Rules
**The Hairline Before Shadow Rule.** Separate adjacent bands, cards, and rows with `1px` hairlines (`#e6ddcf` in Storefront, `#d4dbd5` in Ledger) first, reserving warm shadows for overlays, photo frames, and hover lift.

## Shapes

- **Storefront:** Full pills (`999px`) for CTA buttons and segmented metal/mode toggles; `6px` small controls, `10px` cards, `14px` gallery frames and closing espresso CTA card.
- **Admin:** Crisp utilitarian corners (`4px` badges/panels/rails, `6px` buttons/inputs/sheets, `8px` auth wrapper).
- **Borders & Icons:** Uniform `1px` perimeter borders on rounded panels (never one-sided `border-left` accent bars); inline hairline `<svg>` icons (`strokeWidth="1.35"`–`1.5`) in `apps/storefront/components/ui/Icons.tsx`.

## Components

- **Salon Buttons (`salon-button-primary`, `salon-button-ghost`):** Deep warm espresso `#2b2620` pill (`#fffdf9` text, hover `#1d1914` `-1px` lift, `2px` burnished-gold focus ring, `0.45` disabled opacity) and parchment-bordered ghost pill (`#b08d57` hover border, `#8a6d3f` hover text).
- **Salon Header & Pre-Launch Bar (`salon-header`):** Sticky `56px` frosted alabaster bar (`rgba(255, 253, 249, 0.94)`, `#e6ddcf` border, `Tailtelier`, centered links, `EN / ES / 繁中`, `Bag [0]`) paired with a single-line fixed bottom frosted-alabaster `PreviewNotice` hairline bar (`max-width: 1400px`) calibrated so copy stays cleanly on one line at `1280px`.
- **Atelier Scroll Showcase & Floating Card (`salon-commission-dock`):** Frosted alabaster floating bottom-left card (`rgba(255, 253, 249, 0.92)`, `1px` `#d4c6b2` hairline) synced with the right-side minimal hairline rail (`01 ENGRAVE / 02 CUT / 03 POLISH` → `01–04` keepsakes), whisper-quiet hairline pins, `Front / Reverse` Collar Tag toggle, shared `AtelierMetalToggle`, directional `01 ENGRAVE ↑` replay cue, and deep espresso `#2b2620` `Customize →` CTA.
- **Salon Keepsake Cards (`salon-card`):** Crisp `#ffffff` `<article>` cards (`10px` radius, `1px` `#e6ddcf` border, `#b08d57` gold hover border with warm espresso shadow) framing preloaded dual-layer crossfaded 2K transparent WebP studio renders on sunlit parchment wells, synced Stainless Steel / Golden Brass inline swatches, title, concise description, monospace price, and hairline-arrow `Customize` link propagating `?metal=`.
- **Registrar Rail & Queue Panel (`ledger-rail`):** `236px` `#152822` desktop rail (`Orders`/`Audit`/`Security` with `#e4ece7` active pill, honest `"Pending (this page)"` panel with uniform ochre border and `6px` beacon dot, operator MFA badge, `Sign out`).
- **Registrar Sheets & Actions (`ledger-sheet`, `ledger-button-primary`):** `#ffffff` `6px` ledger sheets (`#d4dbd5` border) with `#152822` primary buttons (`#1e3a31` hover) and semantic `<h1>` auth panels.
- **Inline 5-Node Fulfillment Rail (`ledger-fulfillment-rail`):** Compact row and expanded header progress rail (`Pending → Confirmed → Crafting → Shipped → Delivered`) encoded in the Registrar triad.
- **Order Status Badges (`ledger-status-pending`):** Shared `OrderStatusBadge` (`4px` radius, uppercase monospace) reading each app's `:root` status tokens.

## Do's and Don'ts

### Do:
- **Do** preserve the Two-World boundary: Warm Parchment & Espresso Atelier (`#f7f3ec` / `#fffdf9` / `#2b2620` / `#b08d57`, with sunlit oatmeal-suede & espresso-leather Hero tray and `#2b2620` closing CTA card) in `apps/storefront`, and cool alabaster `#f3f4f1` + forest-ink `#152822` in `apps/admin`.
- **Do** preserve WCAG AA/AAA text contrast on light grounds: use `#2b2620` + `#fffdf9` for primary light-ground buttons, `#8a6d3f` (never raw `#b08d57`) for gold text/links/drafting lines on `#f7f3ec`/`#ffffff`, and `#d4b786` + `#231e18` for gold pills on the dark espresso closing CTA card.
- **Do** colocate styles in Emotion `@emotion/styled` without component selectors (`${OtherComp}`), keeping `globals.css` to `:root` tokens and base defaults.
- **Do** load all fonts locally from `packages/shared/src/fonts/redesign/` via `next/font/local` to honor `font-src 'self'`.
- **Do** keep UI icons as consistent inline hairline SVGs (`strokeWidth="1.35"`–`1.5`) and guard motion with `@media (prefers-reduced-motion: reduce)`.
- **Do** verify `en`, `es`, and `zh-TW` layouts (2-line hero headline balance and zero `390px` horizontal overflow).

### Don't:
- **Don't** place white text on `#b08d57` gold pills (insufficient contrast) or introduce cool blue-black `#0f1012` / generic SaaS blue or purple pills into either app.
- **Don't** add uppercase eyebrow kickers above section `<h2>` headings, decorative `01 / KEEPSAKE` badges, or monospace on prose captions.
- **Don't** put a one-sided `border-left` accent bar on a rounded container—use uniform borders, tonal tints, or `6px` circular beacons.
- **Don't** invent testimonials, ratings, order counts, or turnaround promises; label illustrative proof previews and pre-launch status honestly.
- **Don't** add Tailwind CSS, external icon packs, or remote Google Fonts requests.
