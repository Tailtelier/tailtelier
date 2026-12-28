---
name: Tailtelier
description: Tactile heirloom design system for custom solid-metal pet portrait keepsakes and the studio admin portal.
colors:
  brushed-brass: "#b08d57"
  burnished-bronze: "#8a6d3f"
  pewter-steel: "#9aa2a6"
  parchment: "#f7f3ec"
  ivory: "#fffdf9"
  card-white: "#ffffff"
  linen-line: "#e6ddcf"
  espresso-ink: "#2b2620"
  warm-taupe: "#6b6256"
typography:
  display:
    fontFamily: "Fraunces, Georgia, serif"
    fontSize: "clamp(2.5rem, 5.2vw, 4rem)"
    fontWeight: 600
    lineHeight: 1.1
    letterSpacing: "-0.01em"
  headline:
    fontFamily: "Fraunces, Georgia, serif"
    fontSize: "clamp(2rem, 3.6vw, 2.75rem)"
    fontWeight: 600
    lineHeight: 1.1
    letterSpacing: "-0.01em"
  title:
    fontFamily: "Fraunces, Georgia, serif"
    fontSize: "1.25rem"
    fontWeight: 600
    lineHeight: 1.25
    letterSpacing: "-0.01em"
  body:
    fontFamily: "Inter, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.6
    letterSpacing: "0em"
  label:
    fontFamily: "Inter, system-ui, sans-serif"
    fontSize: "0.72rem"
    fontWeight: 600
    lineHeight: 1.3
    letterSpacing: "0.18em"
rounded:
  sm: "8px"
  md: "12px"
  inner: "14px"
  admin-card: "16px"
  card: "18px"
  lg: "28px"
  pill: "999px"
spacing:
  xs: "8px"
  sm: "12px"
  md: "16px"
  gutter: "24px"
  card: "22px"
  section-mobile: "64px"
  section: "92px"
components:
  button-primary:
    backgroundColor: "{colors.espresso-ink}"
    textColor: "{colors.ivory}"
    rounded: "{rounded.pill}"
    padding: "13px 26px"
  button-ghost:
    backgroundColor: "transparent"
    textColor: "{colors.espresso-ink}"
    rounded: "{rounded.pill}"
    padding: "13px 26px"
  chip-metal:
    backgroundColor: "{colors.card-white}"
    textColor: "{colors.espresso-ink}"
    rounded: "{rounded.pill}"
    padding: "10px 18px"
  chip-metal-selected:
    backgroundColor: "{colors.espresso-ink}"
    textColor: "{colors.ivory}"
  card-storefront:
    backgroundColor: "{colors.card-white}"
    textColor: "{colors.espresso-ink}"
    rounded: "{rounded.card}"
    padding: "22px"
  input-text:
    backgroundColor: "{colors.ivory}"
    textColor: "{colors.espresso-ink}"
    rounded: "{rounded.md}"
    padding: "12px 14px"
  design-option-card:
    backgroundColor: "{colors.card-white}"
    textColor: "{colors.espresso-ink}"
    rounded: "{rounded.inner}"
    padding: "14px 16px"
  header-storefront:
    height: "72px"
    padding: "0 24px"
---

# Design System: Tailtelier

## Overview

**Creative North Star: "The Keepsake Atelier"**

Tailtelier feels like a sunlit jeweler's bench wrapped in cotton rag paper, brushed brass, and walnut ink. `apps/storefront` and `apps/admin` share one tactile language — warm parchment canvases, linen hairlines, editorial serifs, and lifted white cards — paced to each surface. Storefront breathes warmly so pet parents and memorial buyers feel held; admin shifts to ivory and tighter density without losing craft.

We reject clinical e-commerce grids, discount-badge urgency, scarcity timers, and loud novelty pet-store tropes. Color enters through warm metals and hushed archival tints, with espresso-ink shadows rather than stark black.

**Key Characteristics:**
- Stationery grounds (Parchment `--bg`, Ivory `--bg-soft`) under Card White surfaces and `1px` Linen Line hairlines.
- Variable **Fraunces** headings paired with **Inter** UI copy and wide-tracked uppercase eyebrows.
- Keepsake metals — Brushed Brass, Burnished Bronze, Pewter Steel — plus full-pill controls and warm-ink lift.
- Emotion `@emotion/styled` styling; `apps/storefront/app/globals.css` and `apps/admin/app/globals.css` hold only `:root` tokens, resets, and base defaults.

## Colors

A tactile paper-and-metal palette anchored in parchment and espresso ink, accented by brushed brass and pastel lifecycle tints.

### Primary
- **Brushed Brass** (`--gold`): Focus borders/halos, stars, saved-photo checks, dark newsletter CTA (`#c29a63` hover), admin tag.
- **Burnished Bronze** (`--gold-deep`): Light-ground metallic ink — eyebrows, `✦` bullets, `Customize →`, stats, admin ghost buttons, `pending` ink.

### Secondary
- **Pewter Steel** (`--steel`): Muted cool metallic accent for attributions on dark espresso panels.

### Neutral
- **Parchment** (`--bg`): Storefront ground, announcement ink, studio chat bubbles, frosted header (`rgba(247, 243, 236, 0.85)`).
- **Ivory** (`--bg-soft`): Alternating bands, admin canvas, drawer, modals, inputs, dropzones, dark-button ink. Admin table headers use `#fbf6ee`; menu hover `#f4efe6`.
- **Card White** (`--card`) & **Linen Line** (`--line`): Elevated cards/tables/chips with `1px` structural hairlines.
- **Espresso Ink** (`--ink`) & **Warm Taupe** (`--ink-soft`): Primary text, solid pills, dark panels (`#1d1914` hover; CTA to `#3a332a`), and muted secondary copy.

### Lifecycle Tints
`packages/shared/src/ui/OrderStatusBadge.tsx` pairs pastel fills, `1px` borders, and deep ink: `pending`/confirm bar (`#faf0dc`/`#8a6d3f`/`#ecd8b4`), `confirmed`/`delivered` (`#e4f1e6`/`#2f6b3c`/`#c4e2c9`), `in_production` (`#eaf0fb`/`#34508c`/`#cdddf4`), `shipped` (`#ece6f7`/`#553c8b`/`#d6c9ee`), `cancelled`/admin danger (`#f7e7e7`/`#8b3c3c`/`#eccaca`); storefront errors `#b3392f`.

### Named Rules
- **The Warm Ink Rule.** Never use `#000000` or cool grays; every dark tone and shadow derives from Espresso Ink (`#2b2620`).
- **The Brass-Over-Ink Contrast Rule.** Reserve Brushed Brass (`#b08d57`) for borders, icons, stars, and dark fills; use Burnished Bronze (`#8a6d3f`) for small text on light grounds.
- **The Soft-Tinted Status Rule.** Render order states as pastel pills with `1px` borders and deep ink, never saturated blocks.

## Typography

**Display / Body / Label Fonts:** Self-hosted variable **Fraunces** and **Inter** in `packages/shared/src/fonts/` via `next/font/local`, with system CJK fallback on `zh-TW`.
- **Display / Headline / Title:** Hero H1, section H2s, detail H1 (`clamp(2rem, 4vw, 3rem)`), admin `PageTitle` (`1.9rem`), cards/dialogs (`1.2rem`–`1.3rem`), serif prices (`1.05rem`–`1.5rem`).
- **Body & Label:** Prose (`480px`–`520px` measure), `1.18rem` lead, `0.95rem` forms/chat, `0.84rem`–`0.92rem` nav/tables; uppercase Burnished Bronze eyebrows (`0.18em`) and Warm Taupe labels (`0.78rem`/`0.12em`; `0.72rem`/`0.08em`).

### Named Rules
- **The Quiet Editorial Scale Rule.** Keep serif headings at semibold (`600`), `1.1` leading, and `-0.01em` tracking, paired with wide-tracked uppercase sans eyebrows.

## Layout

Centered in `24px` gutters (`16px` mobile nav): `1140px` storefront, `980px` orders, `1100px` (`40px 24px 72px`) in `apps/admin/components/ui.tsx`. Storefront bands pad `92px` (`64px` mobile), alternating Parchment/Ivory with `1px` rules. Product grids run 4 → 2 (`<= 900px`) → full-bleed horizontal scroll-snap carousel (`<= 640px`, `85%` peek). Breakpoints: `480px`, `640px`, `900px`, `1024px`, `1120px` (`es`).

## Elevation & Depth

Tonal layering (Parchment → Ivory → Card White), `1px` hairlines, and frosted sticky bars (`blur(12px)` over `rgba(247, 243, 236, 0.85)` storefront / `rgba(255, 255, 255, 0.92)` admin).
- **Resting (`--shadow-sm`):** `0 8px 24px -16px rgba(43, 38, 32, 0.4)` — reviews, chat, admin cards, primary hover.
- **Focal/Hover (`--shadow`):** `0 18px 40px -24px rgba(43, 38, 32, 0.45)` — product `-6px` hover, modals, medallion, dark panels.
- **Drawer / Popover / Focus:** `-24px 0 60px -40px rgba(43, 38, 32, 0.6)` (`CartDrawer`, `0.42` scrim); `0 18px 40px -18px rgba(43, 38, 32, 0.4)` (`LocaleSwitcher`); `0 0 0 3px rgba(176, 141, 87, 0.28)` brass halo (`4px` active stepper).

### Named Rules
- **The Warm Shadow Rule.** Every shadow uses negative spread and Espresso Ink alpha (`rgba(43, 38, 32, 0.4)`–`0.6`) so cards float gently off warm paper.

## Shapes

Full pills (`999px` buttons, chips, badges, search/newsletter) contrast rounded containers (`8px` thumbs; `12px` inputs/popovers/confirm bar; `14px` wells/dropzones/design-mode/tables; `16px` admin cards & `4px`-pinched bubbles; `18px` storefront cards/modals) and `28px` showcase frames (quote, CTA, medallion). Close buttons (`38px`), radio dots (`18px`), and steppers (`26px`/`18px`) are `50%` circles.

## Components

- **Buttons:** Full-pill actions lifting `-2px` on hover (`0.15s`–`0.2s ease`; `16px 32px` lg, `10px 18px` admin). Primary deepens to `#1d1914` + `--shadow-sm` (`0.55`/`0.5` disabled); Ghost darkens to Espresso Ink (Burnished Bronze in admin); newsletter uses Brushed Brass; admin danger outlines `#eccaca`/`#8b3c3c`.
- **Chips & Badges:** Pill selectors warm to Brushed Brass on hover and invert to Espresso Ink when pressed; `OrderStatusBadge` renders pastel lifecycle pills.
- **Cards:** Hairline Card White vessels. `ProductCard` frames a `1:1` well (`#fffaf2` → `#ece2d2`), Fraunces title/price, and `Customize →`, lifting `-6px` into `--shadow`. Dark blocks use Espresso Ink (`28px`).
- **Inputs & Upload:** Ivory fields focusing to Brushed Brass (`#b3392f`/`#8b3c3c` errors); `1.5px dashed` dropzone turning into a `64px`-thumb preview with Brushed Brass `✓ Photo saved`.
- **Navigation:** `72px` frosted Parchment bar hiding on scroll-down (`0.3s ease`, reduced-motion safe), collapsing at `1024px` (`1120px` `es`). `AdminTopBar` pairs Fraunces wordmark, Brushed Brass `STUDIO ADMIN`, and `#fbf6ee` email pill.
- **Design Mode Selector:** Two `14px` radio cards (`Design with Us` vs. `Leave It to Us`); checked uses Ivory + inset Espresso Ink border + `2px` Brushed Brass focus ring. `Leave It to Us` opens a `<dialog>` modal; `CartDrawer` folds it to a tinted summary.
- **Order Progress Stepper:** Six-stage rail (`Paid` → `Delivered`, `26px`/`18px` markers) with checked dots, pulsing Brushed Brass halo, and staggered spring pops (`cubic-bezier(0.34, 1.56, 0.64, 1)`, `600ms`/step), reduced-motion safe.
- **Order Conversation:** Card White panel (`18px`, `--shadow-sm`), Fraunces header, "Not a live chat" pill, `min(360px, 55vh)` log, right Espresso Ink / left Parchment bubbles, photo composer, and `#faf0dc` "Confirm design" bar.

## Do's and Don'ts

### Do:
- **Do** colocate styles in Emotion `@emotion/styled`; keep `apps/storefront/app/globals.css` and `apps/admin/app/globals.css` to `:root` tokens, resets, and base defaults.
- **Do** alternate storefront sections between Parchment (`#f7f3ec`) and Ivory (`#fffdf9`) with `1px solid #e6ddcf` hairlines.
- **Do** use Burnished Bronze (`#8a6d3f`) rather than Brushed Brass (`#b08d57`) for small eyebrows, links, and status text on light grounds.
- **Do** tint shadows and backdrops with Espresso Ink (`rgba(43, 38, 32, ...)`) and guard motion with `@media (prefers-reduced-motion: reduce)`.
- **Do** share `OrderStatusBadge` and self-hosted Fraunces/Inter fonts from `packages/shared` across storefront and admin.

### Don't:
- **Don't** introduce cold grays, pure `#000000`, neon accents, or urgent promo badges that break the quiet heirloom voice.
- **Don't** replace full-pill (`999px`) controls or softly rounded (`14px`–`18px`) cards with sharp rectangular chrome.
- **Don't** add Tailwind utilities, third-party icon packs, or remote Google Fonts — keep inline stroke SVGs (`1.6`–`1.8`) and `packages/shared/src/fonts/`.
- **Don't** render order status badges as saturated solid blocks; keep the pastel vocabulary in `packages/shared/src/ui/OrderStatusBadge.tsx`.
- **Don't** break locale-aware navigation widths or fixed `72px` header proportions across `en`, `es`, and `zh-TW`.
