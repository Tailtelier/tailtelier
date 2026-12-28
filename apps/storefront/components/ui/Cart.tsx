"use client";

import styled from "@emotion/styled";

/**
 * Reusable cart UI shared across more than one surface. Drawer-specific styles
 * live in components/CartDrawer.tsx; this holds only the pieces reused
 * elsewhere (e.g. the empty state on the checkout-success page).
 *
 * Design tokens are inlined so this component is self-contained and does not
 * depend on the `:root` custom properties declared in globals.css. The font
 * stacks reference the next/font CSS variables set on <html> by app/layout.tsx.
 */
const token = {
  inkSoft: "#6b6256",
};

/**
 * Centered single-column layout used for the order confirmation page (checkout
 * success). Compose with `.container` when page-width padding is wanted:
 * `<CartEmpty className="container">`.
 */
export const CartEmpty = styled.div`
  text-align: center;
  padding: 40px 0 20px;
  display: grid;
  gap: 18px;
  justify-items: center;

  p {
    color: ${token.inkSoft};
    font-size: 1.05rem;
  }

  /* The shorthand padding above overrides the .container side gutters this is
     composed with, so on phones the content ran edge to edge. Restore them. */
  @media (max-width: 640px) {
    padding-inline: 24px;
  }
`;
