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

<!-- impeccable:design-map -->
Name: Tailtelier
Colors: primary: brushed-brass #b08d57; secondary: pewter-steel #9aa2a6; neutral: parchment #f7f3ec; primary: burnished-bronze #8a6d3f; neutral: ivory #fffdf9; neutral: card-white #ffffff (+3 more in the sidecar)
Fonts: Fraunces (display, headline, title); Inter (body, label)
Type sizes: display clamp(2.5rem, 5.2vw, 4rem), headline clamp(2rem, 3.6vw, 2.75rem), title 1.25rem, body 1rem, label 0.72rem
Spacing: xs 8px, sm 12px, md 16px, gutter 24px, card 22px, section-mobile 64px, section 92px
Radius: sm 8px, md 12px, inner 14px, admin-card 16px, card 18px, lg 28px, pill 999px
North Star: "The Keepsake Atelier"
Elevation:
- Resting (`--shadow-sm`): 0 8px 24px -16px rgba(43, 38, 32, 0.4)
- Focal/Hover (`--shadow`): 0 18px 40px -24px rgba(43, 38, 32, 0.45)
- Drawer / Popover / Focus: -24px 0 60px -40px rgba(43, 38, 32, 0.6)
- The Warm Shadow Rule.
Don't:
- Don't introduce cold grays, pure `#000000`, neon accents, or urgent promo badges that break the quiet heirloom voice.
- Don't replace full-pill (`999px`) controls or softly rounded (`14px`–`18px`) cards with sharp rectangular chrome.
- Don't add Tailwind utilities, third-party icon packs, or remote Google Fonts — keep inline stroke SVGs (`1.6`–`1.8`) and `packages/shared/src/fonts/`.
- Don't render order status badges as saturated solid blocks; keep the pastel vocabulary in `packages/shared/src/ui/OrderStatusBadge.tsx`.
- Don't break locale-aware navigation widths or fixed `72px` header proportions across `en`, `es`, and `zh-TW`.
Do:
- Do colocate styles in Emotion `@emotion/styled`; keep `apps/storefront/app/globals.css` and `apps/admin/app/globals.css` to `:root` tokens, resets, and base defaults.
- Do alternate storefront sections between Parchment (`#f7f3ec`) and Ivory (`#fffdf9`) with `1px solid #e6ddcf` hairlines.
- Do use Burnished Bronze (`#8a6d3f`) rather than Brushed Brass (`#b08d57`) for small eyebrows, links, and status text on light grounds.
- Do tint shadows and backdrops with Espresso Ink (`rgba(43, 38, 32, ...)`) and guard motion with `@media (prefers-reduced-motion: reduce)`.
- Do share `OrderStatusBadge` and self-hosted Fraunces/Inter fonts from `packages/shared` across storefront and admin.
Components (14): Buttons, Chips & Badges, Cards, Inputs & Upload, Navigation, Design Mode Selector, Order Progress Stepper, Order Conversation, Primary Button, Ghost Button, Metal Selection Chip, Order Status Badges, Keepsake Product Card, Storefront Navigation Bar
Map: apps/storefront
Map: apps/admin
Map: apps/storefront/app/globals.css
Map: apps/admin/app/globals.css
Map: packages/shared/src/ui/OrderStatusBadge.tsx
Map: packages/shared/src/fonts/
Map: apps/admin/components/ui.tsx
Map: packages/shared
Full: .impeccable/design-full.md (read a section when you need its detail)
