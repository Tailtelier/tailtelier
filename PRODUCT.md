# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Primary: people whose pet has died and who want to keep it close. They arrive with a favorite photo, often one of the last they have, and are buying something they will wear or carry every day in memory of that animal. The experience has to work for someone who is grieving: clear, unhurried and never pushy about the loss.

Also served, but not the primary audience: people buying a gift for a pet owner, and owners celebrating a pet they have now.

## Product Purpose

Tailtelier turns a customer's photo of their pet into a portrait engraved in solid metal: a collar tag, keychain, necklace or bracelet. The customer chooses the piece and metal, uploads a photo and pays; the studio then shares a preview and refines it with the customer until they approve, engraves and hand-finishes the piece, and ships it.

Success is a customer who approves a preview they are proud of and receives a piece that looks like their pet.

## Positioning

Every piece is engraved and finished in Tailtelier's own studio in Los Angeles, by the people who also run the order conversation. Nothing is engraved until the customer has seen a preview and approved it in a private conversation with the studio.

## Operating Context

- Customer flow: browse the shop, open a piece, choose the metal, upload a photo, check out through Stripe. Each order gets a private order page with a conversation where the studio posts the preview and the customer replies, shares photos and approves.
- Order statuses move from paid through approval, in production and shipped; the customer gets an email at confirmation, when production starts, when the order ships (with tracking when available) and on cancellation or refund.
- Customers can find their order again with a short order number and their email ("Manage order").
- Studio staff work in a separate admin portal (`app/admin`) to manage orders, statuses, tracking and the conversation.
- The storefront is localized in English, Spanish and Traditional Chinese (`en`, `es`, `zh-TW`).
- The store is pre-launch: a preview notice tells visitors it is not taking real orders, and checkout is for preview only.

## Capabilities and Constraints

- Pieces and starting prices in the current catalog: collar tags from $49, keychains from $44, necklaces from $69, bracelets from $59 (`lib/products.tsx`).
- Metals per the current FAQ and catalog: stainless steel, 18k gold-plated steel and sterling silver. Open: several studio photos label the gold-tone piece "Brass", which does not match the FAQ; resolve before launch.
- Policies stated in the current copy, to confirm before launch: free engraving, free worldwide shipping, production in 5–7 business days, and a 30-day remake-or-refund promise.
- Stripe, the database and email are each optional; the site runs and the marketing pages work with none of them configured (see `CLAUDE.md`).
- Orders are immutable snapshots of what was bought; webhook retries must not create duplicate orders or resend emails.
- Terminology in use: "keepsake" for the product, "piece", "the studio", "preview", "approve".
- Open: launch date.

## Brand Commitments

- Name: Tailtelier (tail + atelier).
- Logo: `public/logo.png`, a swash serif wordmark with a heart-and-paw mark and the line "Handcrafted pet keepsakes".
- Look: a modern, image-led fine-jewellery storefront at the level of Silvercut (silvercut.com), warm and quiet rather than themed. The owner rejected a costume concept (engraver's proof) as old and unpleasant; prefer the category standard executed with full craft.

## Evidence on Hand

- Product photographs of the studio's own pieces: `public/collar-tags/`, `public/keychains/`, `public/necklaces/`, `public/bracelets/` (each folder's README lists the shots).
- `public/silvercut/hero-bg.jpg` and `hero-bg-mobile.jpg` are temporary images from silvercut.com, not Tailtelier's work; they must be replaced and must not be presented as the studio's.
- No real reviews, ratings or customer numbers exist yet. The current copy's 4.9/5 rating, "2,400+ pet parents", "50,000+ keepsakes", "12 artisans", "40+ countries" and the three named reviews (Maya R., Daniel K., Priya S.) are all placeholders and must not be shown as real.
- Unconfirmed: the founding story about a dog named Biscuit in the About copy. Treat it as a placeholder until confirmed.

## Product Principles

1. Design for someone grieving first. Every step, from the photo upload to the preview to each email, should be gentle, clear and free of sales pressure around loss.
2. Nothing is engraved until the customer approves the preview. The conversation is the core of the product, not an afterthought to checkout.
3. Show the real work. Proof comes from photographs of the studio's own pieces and, later, from real customers; never from invented reviews or numbers.
4. Keep the craft claims true. "Made by hand in Los Angeles" is only said because it is true of every piece.
