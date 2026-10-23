---
name: Tailtelier
description: Handcrafted pet-portrait keepsakes, engraved in solid metal in a small Los Angeles studio.
colors:
  ink: "#2b2119"
  ink-hover: "#3a2d23"
  ink-soft: "#6f6257"
  clay: "#8f5a37"
  warm-white: "#fbf8f4"
  sand: "#f1e9de"
  sand-deep: "#e6d9c8"
  line: "#e9e0d4"
  night: "#211a15"
  night-lift: "#2d241d"
  on-night: "#f4ece2"
  on-night-soft: "#bfb1a2"
  legacy-espresso-ink: "#2b2620"
  legacy-ink-soft: "#6b6256"
  legacy-antique-brass: "#b08d57"
  legacy-brass-deep: "#8a6d3f"
  legacy-warm-linen: "#f7f3ec"
  legacy-linen-soft: "#fffdf9"
  legacy-card-white: "#ffffff"
  legacy-linen-line: "#e6ddcf"
  legacy-steel: "#9aa2a6"
  legacy-danger: "#b3392f"
  legacy-status-pending-bg: "#faf0dc"
  legacy-status-pending-line: "#ecd8b4"
  legacy-status-confirmed-fg: "#2f6b3c"
  legacy-status-confirmed-bg: "#e4f1e6"
  legacy-status-confirmed-line: "#c4e2c9"
  legacy-status-production-fg: "#34508c"
  legacy-status-production-bg: "#eaf0fb"
  legacy-status-production-line: "#cdddf4"
  legacy-status-shipped-fg: "#553c8b"
  legacy-status-shipped-bg: "#ece6f7"
  legacy-status-shipped-line: "#d6c9ee"
  legacy-status-cancelled-fg: "#8b3c3c"
  legacy-status-cancelled-bg: "#f7e7e7"
  legacy-status-cancelled-line: "#eccaca"
typography:
  display:
    fontFamily: "Gloock, Georgia, serif"
    fontSize: "clamp(2.6rem, 5vw, 4.6rem)"
    fontWeight: 400
    lineHeight: 1.02
    letterSpacing: "-0.015em"
  headline:
    fontFamily: "Gloock, Georgia, serif"
    fontSize: "clamp(2rem, 3.4vw, 3rem)"
    fontWeight: 400
    lineHeight: 1.08
    letterSpacing: "-0.01em"
  title:
    fontFamily: "Gloock, Georgia, serif"
    fontSize: "clamp(1.25rem, 1.8vw, 1.6rem)"
    fontWeight: 400
    lineHeight: 1.1
  body-lead:
    fontFamily: "Figtree, system-ui, sans-serif"
    fontSize: "1.08rem"
    fontWeight: 400
    lineHeight: 1.65
  body:
    fontFamily: "Figtree, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.6
  question:
    fontFamily: "Figtree, system-ui, sans-serif"
    fontSize: "clamp(1.05rem, 1.3vw, 1.15rem)"
    fontWeight: 600
    lineHeight: 1.35
  button:
    fontFamily: "Figtree, system-ui, sans-serif"
    fontSize: "0.98rem"
    fontWeight: 600
    lineHeight: 1.2
  label:
    fontFamily: "Figtree, system-ui, sans-serif"
    fontSize: "0.92rem"
    fontWeight: 500
    lineHeight: 1.3
  legacy-display:
    fontFamily: "Fraunces, Georgia, serif"
    fontSize: "clamp(2rem, 3.6vw, 2.75rem)"
    fontWeight: 600
    lineHeight: 1.1
    letterSpacing: "-0.01em"
  legacy-body:
    fontFamily: "Inter, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.6
rounded:
  tile: "16px"
  pill: "999px"
  legacy-card: "18px"
  legacy-panel: "28px"
  legacy-field: "12px"
spacing:
  gutter: "32px"
  gutter-phone: "20px"
  tile-gap: "16px"
  split-gap: "clamp(40px, 6vw, 96px)"
  section: "clamp(80px, 10vw, 136px)"
  section-compact: "clamp(72px, 9vw, 120px)"
components:
  button-pill:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.on-night}"
    typography: "{typography.button}"
    rounded: "{rounded.pill}"
    padding: "0 28px"
    height: "52px"
  button-pill-hover:
    backgroundColor: "{colors.ink-hover}"
  text-link:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    typography: "{typography.button}"
  piece-tile:
    backgroundColor: "{colors.night-lift}"
    textColor: "{colors.on-night}"
    rounded: "{rounded.tile}"
  photo-frame:
    backgroundColor: "{colors.sand}"
    rounded: "{rounded.tile}"
  close-panel:
    backgroundColor: "{colors.sand}"
    textColor: "{colors.ink}"
    rounded: "{rounded.tile}"
    padding: "clamp(36px, 6vw, 88px)"
  announce-bar:
    backgroundColor: "{colors.night}"
    textColor: "{colors.on-night}"
    padding: "10px 16px"
  header-bar:
    backgroundColor: "{colors.warm-white}"
    textColor: "{colors.ink-soft}"
    typography: "{typography.label}"
    height: "72px"
  footer:
    backgroundColor: "{colors.sand}"
    textColor: "{colors.ink}"
    padding: "64px 0 28px"
  legacy-status-pill-pending:
    backgroundColor: "{colors.legacy-status-pending-bg}"
    textColor: "{colors.legacy-brass-deep}"
    rounded: "{rounded.pill}"
    padding: "8px 16px"
  legacy-status-pill-confirmed:
    backgroundColor: "{colors.legacy-status-confirmed-bg}"
    textColor: "{colors.legacy-status-confirmed-fg}"
    rounded: "{rounded.pill}"
    padding: "8px 16px"
  legacy-status-pill-in-production:
    backgroundColor: "{colors.legacy-status-production-bg}"
    textColor: "{colors.legacy-status-production-fg}"
    rounded: "{rounded.pill}"
    padding: "8px 16px"
  legacy-status-pill-shipped:
    backgroundColor: "{colors.legacy-status-shipped-bg}"
    textColor: "{colors.legacy-status-shipped-fg}"
    rounded: "{rounded.pill}"
    padding: "8px 16px"
  legacy-status-pill-cancelled:
    backgroundColor: "{colors.legacy-status-cancelled-bg}"
    textColor: "{colors.legacy-status-cancelled-fg}"
    rounded: "{rounded.pill}"
    padding: "8px 16px"
---

# Design System: Tailtelier

## Overview

**Creative North Star: "The Quiet Showcase"**

Tailtelier is a modern fine-jewellery storefront played straight, at the finish level of the category's best shops but warmer and quieter. The studio's own photographs carry the page: warm-white ground, sand bands, espresso ink in place of black, and one deep night tone that sets the pieces and the memorial passage apart. Headlines are set in Gloock, a high-contrast display serif; everything people read or press is set in Figtree. Pages are spacious, built on a 1280px column, and paced in alternating light, sand and night bands.

Components are plain and well finished: pill buttons, underlined text links, 16px-radius photo tiles and hairline rules. Surfaces are flat; depth comes from tone changes between bands, plus one lifted photograph in the studio section. There is no costume: no paper textures, no gradients used as material, no props. The only gradient in the system is the legibility scrim under a tile label.

**Scope.** This system currently covers the home page (`/[locale]`) and the shared chrome (announcement bar, header, footer). The shop, product, checkout, order and legal pages and the admin portal still use the older linen, Fraunces and Inter tokens (the `:root` variables in `app/globals.css` and tokens inlined in those components). They are recorded below under the `legacy-` prefix because they are still live on those routes. They are not the direction for new work.

**Key Characteristics:**
- Warm White ground, Sand bands, one Night band per story beat that needs contrast.
- Ink for text and the primary pill; Ink Soft for leads and secondary copy; Clay only for small accents.
- Gloock 400 for headlines, numerals and term values; Figtree for body, questions, buttons and navigation.
- 16px-radius photo tiles, full-pill buttons, 1px hairlines.
- Flat by default; one lifted photograph.
- Motion is slow and settles (cubic-bezier(0.16, 1, 0.3, 1)); every animation stops under reduced motion.

## Colors

A warm, low-chroma palette taken from the studio's photographs: warm white, sand and espresso, with a single clay accent and a deep night tone for contrast bands.

### Primary
- **Espresso Ink** (ink): every headline and primary text on light grounds, the primary pill button, FAQ hairline top rule, header cart badge. Hover on the pill deepens to **Espresso Lift** (ink-hover).

### Secondary
- **Clay** (clay): small accents only: the step numerals in "How it works", FAQ question hover, footer link hover, and the focus ring on pills and text links. 5.4:1 on Warm White.

### Neutral
- **Warm White** (warm-white): the page ground for the hero, how-it-works, FAQ and closing sections; the header at 94% opacity with a 12px backdrop blur.
- **Sand** (sand): the studio band, the closing panel, the footer, photo placeholders behind loading images, and the 8px mat around the lifted photograph.
- **Deep Sand** (sand-deep): placeholder fill behind the overlapped studio photographs.
- **Hairline** (line): facts strip rules, step dividers, FAQ item dividers, header bottom rule. On Sand, rules use ink at 14% (rgba(43, 33, 25, 0.14)) instead.
- **Ink Soft** (ink-soft): leads, step and FAQ answers, nav links at rest, term labels, footer secondary text.
- **Night** (night): the pieces band, the memorial passage and the announcement bar.
- **Night Lift** (night-lift): placeholder fill behind photographs on Night.
- **On Night** (on-night) and **On Night Soft** (on-night-soft): headings and secondary copy on Night; On Night is also the text of the primary pill and the focus ring on piece tiles.

### Legacy (shop, product, checkout, orders, legal, admin)
- **Legacy Espresso Ink** (legacy-espresso-ink), **Legacy Ink Soft** (legacy-ink-soft), **Legacy Warm Linen** (legacy-warm-linen, the `body` background from `globals.css`), **Legacy Linen Soft**, **Legacy Card White**, **Legacy Linen Line**, **Legacy Antique Brass** and **Legacy Brass Deep**, and **Legacy Steel**: the previous linen palette, still the ground and ink on every non-home route and inside the cart drawer and locale switcher.
- **Legacy Danger** (legacy-danger): form and conversation errors.
- **Order status pills** (legacy-status-*): soft tinted fill, matching hairline and darker text per status: pending (Brass Deep on pale gold), confirmed and delivered (green), in production (blue), shipped (violet), cancelled (muted red). Used only on order pages and in the admin portal (`components/OrderStatusBadge.tsx`).

### Named Rules
**The Espresso-Not-Black Rule.** Text and dark fills are Ink or Night, never pure black. White appears only as text on photographs and as the light pill's hover.

**The Clay Detail Rule.** Clay marks a numeral, a hover or a focus ring. It never fills a button, band or card.

**The Three Grounds Rule.** A section sits on Warm White, Sand or Night. Bands change ground to mark a new story beat; there is no fourth ground colour.

## Typography

**Display Font:** Gloock (with Georgia, serif), weight 400 only
**Body Font:** Figtree (with system-ui, sans-serif), weights 400, 500, 600

**Character:** A sharp, high-contrast serif that reads like an engraved mark, paired with a warm, open sans. Both load through `next/font` as `--font-gloock` and `--font-figtree` (`app/fonts.ts`). The legacy routes load Fraunces and Inter from the same file.

### Hierarchy
- **Display** (Gloock 400, clamp(2.6rem, 5vw, 4.6rem), line-height 1.02, -0.015em): the hero h1 only, balanced wrapping.
- **Headline** (Gloock 400, clamp(2rem, 3.4vw, 3rem), line-height 1.08, -0.01em): every section heading. The memorial passage sets its line slightly larger (up to 3.6rem) because the line is the passage.
- **Title** (Gloock 400, up to 1.6rem, line-height 1.1): piece names on tiles. The same face sets step numerals (1.5rem, Clay) and studio term values (1.35rem).
- **Body Lead** (Figtree 400, 1.08rem, line-height 1.65, max 34em): the sentence under each headline; the hero lead scales up to 1.18rem.
- **Body** (Figtree 400, 1rem, line-height 1.6): step text and FAQ answers (1.02rem), capped at 34–36em.
- **Question** (Figtree 600, about 1.05–1.15rem, line-height 1.35): FAQ questions and step titles (1.06rem).
- **Button** (Figtree 600, 0.98rem): pills and text links.
- **Label** (Figtree 500, 0.92rem): nav links, tile prices, facts strip (0.95rem), footer links. The announcement bar uses Figtree 500 at 0.84rem with 0.02em tracking.

### Named Rules
**The Serif Names, Sans Explains Rule.** Gloock sets headings, names, numerals and short values; anything read as a sentence and anything pressed is Figtree.

**The One Weight Rule.** Gloock is used at 400 only. Hierarchy comes from size, not weight.

## Layout

A 1280px column with 32px side gutters (20px at 640px and below) holds every section. The hero breaks the column on the right: its copy aligns to the column's left edge while its two photographs run off the right edge of the viewport, the second dropped 18% lower. On phones the photographs sit above the copy.

Sections use generous vertical padding: clamp(80px, 10vw, 136px) for content bands, clamp(72px, 9vw, 120px) for the pieces band and the close. Two-column splits are equal halves (photo against copy) with a clamp(40px, 6vw, 96px) gap; the memorial uses 0.7fr / 1.3fr and the FAQ 0.8fr / 1.2fr with the heading on the left. Pieces are a four-up grid of 4:5 tiles with 16px gaps, two-up at 960px and 10px gaps at 560px.

Breakpoints: 960px (home splits stack), 900px (FAQ and footer stack), 640px (gutters tighten, footer single column), 560px (tile labels stack), 480px (studio terms single column). The header collapses to a menu at 1024px (1120px for Spanish, whose labels run longer). Sections that are nav targets carry a 72px scroll margin for the sticky header.

## Elevation & Depth

Flat by default. Depth comes from the change of ground between Warm White, Sand and Night bands, from photographs, and from hairlines. The sticky header uses translucency and a 12px backdrop blur rather than a shadow.

### Shadow Vocabulary
- **Lifted print** (`box-shadow: 0 24px 48px -24px rgba(43, 33, 25, 0.45)`, with an 8px Sand outline as a mat): the single front photograph in the studio pair, overlapped on the one behind it like two prints on a table.

### Named Rules
**The One Lift Rule.** One photograph per page may lift; nothing else casts a shadow. Cards, tiles, buttons and panels are flat.

## Shapes

Two shapes. Photographs, tiles and the closing panel are softly rounded at 16px; a photo that runs off the page edge keeps its radius only on the inner side. Buttons, the mobile shop link and the cart badge are full pills (999px). Rules are 1px hairlines. The FAQ toggle is a drawn plus (two 1.4px bars) that rotates 45° to a cross when open.

The legacy routes use 18px cards, 28px dark panels and 12px fields.

## Components

### Buttons
Solid, confident pills with a trailing arrow.
- **Shape:** full pill (999px), 52px tall, 28px horizontal padding.
- **Primary:** Ink fill with On Night text, Figtree 600 at 0.98rem, a 16px stroke arrow after the label.
- **Hover / Focus:** fill deepens to Espresso Lift and the arrow slides 3px right over 0.3s; focus shows a 2px Clay outline at 3px offset.
- **Text link:** the secondary action beside a pill: Figtree 600, 1px underline at 5px offset that thickens to 2px on hover; same Clay focus ring. On Night it takes On Night colour.
- Only the dark pill ships on the page; the primitive also defines light and outline variants, unused so far.

### Piece Tiles
The signature component. A 4:5 photograph at 16px radius on the Night band, linking to the piece. A dark scrim rises from the bottom 55% so the label reads: the piece name in Gloock and "from" price in Figtree 500, set 20px in from the edges (stacked on phones). Hover slowly scales the photograph to 1.04 over 0.9s; focus shows a 2px On Night outline.

### Cards / Containers
- **Closing panel:** a Sand panel at 16px radius, copy on one half and a full-bleed photograph on the other, copy padding clamp(36px, 6vw, 88px).
- **Facts strip:** three equal cells between hairlines on Warm White, Figtree 500 at 0.95rem, centred; stacks with horizontal rules at 960px.
- No shadows (see Elevation & Depth); separation is by ground and hairline.

### Lists
- **Numbered steps:** a real sequence, so the numerals stay: Gloock numerals in Clay in a 48px column, Figtree 600 title, Ink Soft text, hairline above and below each step.
- **Studio terms:** a two-column definition list, Ink Soft Figtree label over a Gloock value, ruled at the top of each pair.
- **FAQ accordion:** native details/summary under a 1px Ink top rule, hairline dividers, Figtree 600 questions that turn Clay on hover, a drawn plus that rotates to a cross (0.4s), 2px Ink focus outline.

### Navigation
- **Announcement bar:** full-width Night bar, On Night Figtree 500 at 0.84rem, centred.
- **Header:** sticky 72px bar on Warm White at 94% with a 12px blur and a hairline below; logo left, Ink Soft Figtree 500 links at 0.92rem that darken to Ink on hover, locale switcher, a borderless cart icon with an Ink count badge. It slides out of view when scrolling down and returns on scroll up (0.3s). Below the collapse point: hamburger left, logo centred, cart right; the menu expands downward (grid-rows 0fr to 1fr) with a pill shop link leading and rows staggered in.
- **Footer:** Sand ground with an ink-14% top rule, a 2fr / 1fr / 1fr / 1fr grid (brand plus three link columns), Ink links that turn Clay on hover, and a ruled bottom line for copyright and legal links. Column titles are small uppercase Figtree (0.78rem, 0.14em) in Ink Soft; this treatment belongs to footer column titles only.

### Legacy: Order Status Pills
On order pages and in the admin portal: pill, 8px 16px padding, tinted fill with matching hairline and darker text per status (see Colors). Not used on home or chrome.

## Do's and Don'ts

### Do:
- **Do** take home and chrome colours from `lib/home-theme.ts`: Ink for text, Ink Soft for leads, Clay only for numerals, hovers and focus rings.
- **Do** put each section on Warm White, Sand or Night, and let the change of ground mark the next story beat.
- **Do** let the studio's photographs carry the page: 16px-radius tiles, 4:5 for pieces and portraits.
- **Do** set headings in Gloock 400 and everything read or pressed in Figtree.
- **Do** give every pill and link a visible focus ring (2px Clay, 3px offset; On Night on dark tiles).
- **Do** use the settle ease (cubic-bezier(0.16, 1, 0.3, 1)) and switch every animation off under reduced motion.
- **Do** keep order status colours to order pages and the admin portal.

### Don't:
- **Don't** add ratings, stars, counts, badges or invented reviews; proof is the studio's own photographs.
- **Don't** add paper textures, decorative gradients or props; the only gradient is a legibility scrim on photographs.
- **Don't** add shadows beyond the one lifted print.
- **Don't** use pure black text or a fourth section ground.
- **Don't** put small uppercase labels above headings; uppercase tracked type is limited to footer column titles.
- **Don't** build new surfaces on the `legacy-` tokens, Fraunces or Inter; they describe routes not yet moved to this system.
