---
name: Tailtelier
description: Handcrafted pet-portrait keepsakes, engraved in solid metal in a small Los Angeles studio.
colors:
  espresso-ink: "#2b2620"
  espresso-deep: "#1d1914"
  ink-soft: "#6b6256"
  antique-brass: "#b08d57"
  brass-deep: "#8a6d3f"
  warm-linen: "#f7f3ec"
  linen-soft: "#fffdf9"
  card-white: "#ffffff"
  linen-line: "#e6ddcf"
  steel: "#9aa2a6"
  danger: "#b3392f"
  status-pending-bg: "#faf0dc"
  status-pending-line: "#ecd8b4"
  status-confirmed-fg: "#2f6b3c"
  status-confirmed-bg: "#e4f1e6"
  status-confirmed-line: "#c4e2c9"
  status-production-fg: "#34508c"
  status-production-bg: "#eaf0fb"
  status-production-line: "#cdddf4"
  status-shipped-fg: "#553c8b"
  status-shipped-bg: "#ece6f7"
  status-shipped-line: "#d6c9ee"
  status-cancelled-fg: "#8b3c3c"
  status-cancelled-bg: "#f7e7e7"
  status-cancelled-line: "#eccaca"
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
    fontSize: "1.22rem"
    fontWeight: 600
    lineHeight: 1.1
    letterSpacing: "-0.01em"
  body-lead:
    fontFamily: "Inter, system-ui, sans-serif"
    fontSize: "1.18rem"
    fontWeight: 400
    lineHeight: 1.6
  body:
    fontFamily: "Inter, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.6
  button:
    fontFamily: "Inter, system-ui, sans-serif"
    fontSize: "0.95rem"
    fontWeight: 600
    lineHeight: 1.2
  label:
    fontFamily: "Inter, system-ui, sans-serif"
    fontSize: "0.72rem"
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: "0.18em"
rounded:
  pill: "999px"
  panel: "28px"
  card: "18px"
  bubble: "16px"
  media: "14px"
  field: "12px"
  thumb: "10px"
spacing:
  gutter: "24px"
  split: "60px"
  section: "92px"
  section-compact: "64px"
components:
  button-primary:
    backgroundColor: "{colors.espresso-ink}"
    textColor: "{colors.linen-soft}"
    typography: "{typography.button}"
    rounded: "{rounded.pill}"
    padding: "13px 26px"
  button-primary-hover:
    backgroundColor: "{colors.espresso-deep}"
  button-primary-lg:
    backgroundColor: "{colors.espresso-ink}"
    textColor: "{colors.linen-soft}"
    rounded: "{rounded.pill}"
    padding: "16px 32px"
  button-ghost:
    backgroundColor: "transparent"
    textColor: "{colors.espresso-ink}"
    typography: "{typography.button}"
    rounded: "{rounded.pill}"
    padding: "13px 26px"
  metal-chip:
    backgroundColor: "{colors.card-white}"
    textColor: "{colors.espresso-ink}"
    rounded: "{rounded.pill}"
    padding: "10px 18px"
  metal-chip-selected:
    backgroundColor: "{colors.espresso-ink}"
    textColor: "{colors.linen-soft}"
  status-pill-pending:
    backgroundColor: "{colors.status-pending-bg}"
    textColor: "{colors.brass-deep}"
    rounded: "{rounded.pill}"
    padding: "8px 16px"
  status-pill-confirmed:
    backgroundColor: "{colors.status-confirmed-bg}"
    textColor: "{colors.status-confirmed-fg}"
    rounded: "{rounded.pill}"
    padding: "8px 16px"
  status-pill-in-production:
    backgroundColor: "{colors.status-production-bg}"
    textColor: "{colors.status-production-fg}"
    rounded: "{rounded.pill}"
    padding: "8px 16px"
  status-pill-shipped:
    backgroundColor: "{colors.status-shipped-bg}"
    textColor: "{colors.status-shipped-fg}"
    rounded: "{rounded.pill}"
    padding: "8px 16px"
  status-pill-cancelled:
    backgroundColor: "{colors.status-cancelled-bg}"
    textColor: "{colors.status-cancelled-fg}"
    rounded: "{rounded.pill}"
    padding: "8px 16px"
  product-card:
    backgroundColor: "{colors.card-white}"
    textColor: "{colors.espresso-ink}"
    rounded: "{rounded.card}"
    padding: "22px"
  dark-panel:
    backgroundColor: "{colors.espresso-ink}"
    textColor: "{colors.warm-linen}"
    rounded: "{rounded.panel}"
    padding: "44px 38px"
  text-field:
    backgroundColor: "{colors.linen-soft}"
    textColor: "{colors.espresso-ink}"
    rounded: "{rounded.field}"
    padding: "12px 14px"
  chat-bubble-customer:
    backgroundColor: "{colors.espresso-ink}"
    textColor: "{colors.linen-soft}"
    rounded: "{rounded.bubble}"
    padding: "10px 14px"
  chat-bubble-studio:
    backgroundColor: "{colors.warm-linen}"
    textColor: "{colors.espresso-ink}"
    rounded: "{rounded.bubble}"
    padding: "10px 14px"
  announce-bar:
    backgroundColor: "{colors.espresso-ink}"
    textColor: "{colors.warm-linen}"
    padding: "9px 16px"
---

# Design System: Tailtelier

## Overview

**Creative North Star: "The Linen Workbench"**

Tailtelier looks like a craftsperson's bench set out on warm linen: an off-white ground, espresso-brown type in place of black, and small antique-brass details that read like the hardware on a finished piece. The headings are set in Fraunces, a soft, warm serif; everything people read at length or act on is set in Inter. Pages are calm and evenly paced, with generous section spacing inside a 1140px column.

Components are refined and restrained. Fills are quiet, edges are hairlines, and the only flourish is a gentle lift on hover. The work is meant to be shown by the product photographs, which are shot in warm afternoon light on sand-coloured card and sit naturally on the linen ground. Depth is a soft lift: cards and dark panels rest on warm, diffuse shadows tinted with the espresso ink, and hovering lifts them a little further.

This file records the current look as a reference. A redesign toward a more luxurious direction is under discussion and would replace it.

**Key Characteristics:**
- Warm linen ground (Warm Linen) with near-white panels (Linen Soft, Card White) separated by Linen Line hairlines.
- Espresso Ink for all primary text and dark fills; Ink Soft for secondary text.
- Antique Brass and Brass Deep reserved for small details: stars, labels, links, focus and hover borders, one button.
- Fraunces for headings, prices and questions; Inter for body, buttons and labels.
- Pill-shaped controls, 18px cards, 28px dark panels, circles for medallions and step numbers.
- Soft, warm, espresso-tinted shadows; hover lifts of 2px (buttons) and 6px (cards).

## Colors

A warm, low-contrast neutral palette of linen and espresso, with brass as the only accent and a separate set of soft status colours for orders.

### Primary
- **Espresso Ink** (espresso-ink): all headings and body text, the primary button, the announcement bar, the dark quote and newsletter panels, and the customer's chat bubbles. Hover on the primary button deepens to **Espresso Deep** (espresso-deep).

### Secondary
- **Antique Brass** (antique-brass): rating stars, the newsletter button, and the hover and focus border on metal chips, the upload area and text fields. It is an accent, never a field colour.
- **Brass Deep** (brass-deep): small uppercase labels above headings, "Customize →" links, the FAQ plus signs, stat figures, the product icon art and the pending-order status text.

### Neutral
- **Warm Linen** (warm-linen): the page ground, the studio's chat bubbles and the translucent sticky header (at 85% opacity).
- **Linen Soft** (linen-soft): alternating section grounds (value strip, craft feature, reviews), the footer, form fields, and text on dark fills.
- **Card White** (card-white): product cards, review cards and the conversation panel.
- **Linen Line** (linen-line): every hairline border and divider.
- **Ink Soft** (ink-soft): secondary text, captions, labels and placeholder copy.
- **Steel** (steel): only the attribution line on the dark quote panel.
- **Danger** (danger): error messages in forms and the conversation. The cart drawer uses a second, slightly different red (#b3261e); this is a drift, not a second token.

### Status
Order status pills use soft tinted fills with a matching hairline and a darker text colour: pending (Brass Deep on pale gold), confirmed and delivered (green), in production (blue), shipped (violet), cancelled (muted red), and a neutral fallback on Warm Linen. These appear only on order pages and in the admin portal.

### Named Rules
**The Espresso-Not-Black Rule.** Text and dark fills are Espresso Ink, never pure black; the darkest value in the system is Espresso Deep, used only for hover.

**The Brass Detail Rule.** Brass marks details: a star, a label, a link, a focus border, one button. It never fills a section or a card.

## Typography

**Display Font:** Fraunces (with Georgia, serif)
**Body Font:** Inter (with system-ui, sans-serif)

**Character:** A soft, rounded serif for anything that speaks (headings, prices, step numbers, FAQ questions) paired with a neutral sans for everything that explains or acts. Both are loaded through `next/font` as `--font-fraunces` and `--font-inter`.

### Hierarchy
- **Display** (Fraunces 600, clamp(2.5rem, 5.2vw, 4rem), line-height 1.1): the hero headline only.
- **Headline** (Fraunces 600, clamp(2rem, 3.6vw, 2.75rem), line-height 1.1): section headings, usually centred above the section.
- **Title** (Fraunces 600, about 1.1–1.22rem, line-height 1.1): product card names, process step names, value-strip items, FAQ questions (1.12rem, weight 500) and prices (1.05rem).
- **Body Lead** (Inter 400, 1.18rem, line-height 1.6): the hero's supporting sentence.
- **Body** (Inter 400, 1rem, line-height 1.6): paragraphs, kept to about 480–560px wide; secondary copy drops to 0.85–0.92rem in Ink Soft.
- **Button** (Inter 600, 0.95rem; 1rem on large buttons): every button and chip.
- **Label** (Inter 600, 0.72rem, letter-spacing 0.18em, uppercase): the small labels above section headings, in Brass Deep.

### Named Rules
**The Serif Speaks, Sans Explains Rule.** Fraunces is for words that are read as a title or a figure; anything longer than a line, and anything you press, is Inter.

## Layout

A single centred column, 1140px wide with 24px side padding, holds every section. Sections are separated by 92px of vertical padding (64px at 640px and below; the hero uses 96px top and 88px bottom) and alternate between Warm Linen and Linen Soft grounds, with Linen Line hairlines at the seams.

Common patterns: a centred heading block (max 620px) above a grid; two-column splits at 0.9fr/1.1fr or 1.1fr/0.9fr with a 60px gap; product cards in a carousel row; review cards in three equal columns with 24px gaps; a five-column process row that becomes two columns at 900px and one at 640px; and the FAQ as a 0.8fr/1.2fr split with the heading on the left.

Breakpoints are 900px (splits stack, the header becomes a menu) and 640px (single column, tighter padding), with an occasional 480px step. On phones the hero becomes a full-bleed portrait photograph with the copy set over a dark scrim at the bottom.

## Elevation & Depth

The system uses a soft lift. Surfaces separate first by tone and hairline; cards and dark panels then rest on warm, diffuse shadows tinted with Espresso Ink, and hover lifts them further.

### Shadow Vocabulary
- **Soft rest** (`box-shadow: 0 8px 24px -16px rgba(43, 38, 32, 0.4)`): review cards, hero badges and primary-button hover.
- **Lifted** (`box-shadow: 0 18px 40px -24px rgba(43, 38, 32, 0.45)`): product-card hover, the dark quote panel, the newsletter panel and the medallion.
- **Drawer** (`box-shadow: -24px 0 60px -40px rgba(43, 38, 32, 0.6)`): the cart drawer as it slides in.
- **Medallion highlight** (`inset 0 2px 6px rgba(255, 255, 255, 0.7)`): added inside the round medallion so the disc reads as polished metal.

### Named Rules
**The Warm Shadow Rule.** Every shadow is tinted with Espresso Ink (rgba 43, 38, 32) and uses a negative spread so it pools under the object; no grey or black shadows.

**The Gentle Lift Rule.** Hover lifts are small and quick: buttons rise 2px in 0.15s, cards rise 6px in 0.2s.

## Shapes

Every control is a pill (999px): buttons, metal chips, status pills, badges and the newsletter field. Content containers are softly rounded: 18px for cards and the conversation panel, 28px for the large dark panels and the medallion frame, 14px for photographs inside cards and the upload area, 16px for chat bubbles (with one tightened 4px corner on the sender's side), 12px for text fields and 10px for thumbnails. Circles carry the medallion discs and the numbered process steps. Product art and medallions sit on a soft radial cream wash rather than a flat fill.

## Components

### Buttons
Quiet, solid and pill-shaped.
- **Shape:** full pill (999px).
- **Primary:** Espresso Ink fill with Linen Soft text, Inter 600 at 0.95rem, padding 13px 26px (16px 32px for the large size).
- **Hover / Focus:** rises 2px and deepens to Espresso Deep with the soft rest shadow; disabled drops to 55% opacity with no lift.
- **Ghost:** transparent with a Linen Line border and Espresso Ink text; the border darkens to Espresso Ink on hover.
- **Newsletter:** on the dark panel, an Antique Brass pill with Espresso Deep text.

### Chips
- **Metal chips:** Card White pills with a Linen Line border; hover turns the border Antique Brass; the selected metal fills with Espresso Ink and Linen Soft text.
- **Status pills:** tinted fill, matching hairline and darker text per order status (see Colors), padding 8px 16px, Inter 600 at 0.82rem.

### Cards / Containers
- **Corner Style:** 18px for product and review cards; 28px for dark panels.
- **Background:** Card White on Warm Linen or Linen Soft grounds; dark panels in Espresso Ink.
- **Shadow Strategy:** soft rest on review cards; lifted on hover for product cards and at rest for dark panels (see Elevation & Depth).
- **Border:** a Linen Line hairline on light cards.
- **Internal Padding:** 22px on product cards, 28px on review cards, 44px 38px on the quote panel, 64px 32px on the newsletter panel.

### Inputs / Fields
- **Style:** Linen Soft fill, Linen Line hairline, 12px radius, padding 12px 14px, Inter at 0.95rem; labels in Inter 600 at 0.82rem, Ink Soft.
- **Focus:** the outline is removed and the border turns Antique Brass.
- **Upload area:** a 1.5px dashed Linen Line border on Linen Soft with a 14px radius; hover turns the border Antique Brass and the text Espresso Ink.
- **Error:** message text in Danger.

### Navigation
A sticky 72px bar on translucent Warm Linen (85%) with a 12px backdrop blur and a Linen Line hairline below. It holds the logo, plain text links in Inter at 0.92rem, a primary "Create Yours" pill and a round cart button with an ink count badge. At 900px it collapses into a menu that opens a Linen Soft panel. A full-width Espresso Ink announcement bar sits above it in small, slightly tracked Inter.

### Order Conversation
The signature component: the private conversation where the studio shares a preview and the customer approves it. It sits in a Card White panel (18px radius, hairline, soft rest shadow). The customer's messages are right-aligned Espresso Ink bubbles with Linen Soft text; the studio's are left-aligned Warm Linen bubbles with a hairline. Photo attachments sit inside bubbles at a 10px radius, and the composer uses a 12px field on Linen Soft.

### Medallion
A round, engraved-disc rendering of a piece's icon: a radial cream-to-sand gradient disc with the lifted shadow and an inner highlight, set in a 28px Linen Soft frame with a small uppercase Brass Deep caption.

## Do's and Don'ts

### Do:
- **Do** take colours from the tokens above; Espresso Ink for text and dark fills, Ink Soft for secondary text, Linen Line for every hairline.
- **Do** keep every control a pill (999px) and every content card at 18px.
- **Do** tint shadows with Espresso Ink and keep hover lifts to 2px for buttons and 6px for cards.
- **Do** set headings, prices and questions in Fraunces 600 and everything else in Inter.
- **Do** keep status colours to order pages and the admin portal.

### Don't:
- **Don't** use pure black text or grey shadows.
- **Don't** use Antique Brass for text on Warm Linen (2.8:1); use Brass Deep, which reaches 4.8:1 on Linen Soft but only 4.4:1 on Warm Linen, so keep it to large or bold text there.
- **Don't** fill sections or cards with brass.
- **Don't** remove a focus outline without a visible replacement; the current text fields rely on a brass border alone.
- **Don't** add new reds or greys; the cart drawer's #b3261e should become Danger.
