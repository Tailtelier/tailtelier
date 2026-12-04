# Backlog

Ideas and pending changes recorded for later. Nothing here is implemented yet.

## Cart: only "Add to cart" commits product-page choices

**Status:** not started. Recorded 2026-12-04.

**Problem:** product-page option selections currently write straight into
`CartContext`, so a choice counts before the shopper presses **Add to cart**.

**Possible directions:**

- **Make product-page options a draft.** Keep values chosen on the product page
  in the page's own local state, and write them into `CartContext` only when
  **Add to cart** is pressed. The cart's **Edit** keeps modifying the cart item
  directly.
- **Don't keep "skip" when the cart is empty.** For example, when the cart has
  no items, always show and use the preview.
