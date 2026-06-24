"use client";

import styled from "@emotion/styled";

/**
 * Reusable styled components for the cart UI. Extracted from the old `.cart-*`
 * rules in globals.css so the cart page and any other surface (e.g. the
 * checkout success page) can share the same building blocks.
 *
 * Design tokens are inlined so these components are self-contained and do not
 * depend on the `:root` custom properties declared in globals.css. The font
 * stacks reference the next/font CSS variables set on <html> by app/layout.tsx.
 */
const token = {
  bgSoft: "#fffdf9",
  ink: "#2b2620",
  inkSoft: "#6b6256",
  line: "#e6ddcf",
  goldDeep: "#8a6d3f",
  radiusLg: "28px",
  danger: "#b3261e",
  serif: "var(--font-fraunces), Georgia, serif",
  sans: "var(--font-inter), system-ui, sans-serif",
};

const tablet = "@media (max-width: 900px)";

/**
 * Centered single-column layout used for the empty-cart state and the order
 * confirmation page. Compose with `.container` when page-width padding is
 * wanted: `<CartEmpty className="container">`.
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
`;

export const CartGrid = styled.div`
  display: grid;
  grid-template-columns: 1.6fr 0.9fr;
  gap: 40px;
  align-items: start;

  ${tablet} {
    grid-template-columns: 1fr;
    gap: 40px;
  }
`;

export const CartItems = styled.ul`
  list-style: none;
  display: grid;
  gap: 0;
`;

export const CartItem = styled.li`
  display: grid;
  grid-template-columns: 1fr auto auto;
  gap: 24px;
  align-items: center;
  padding: 22px 0;
  border-bottom: 1px solid ${token.line};

  &:first-of-type {
    border-top: 1px solid ${token.line};
  }
`;

export const CartItemMain = styled.div`
  h3 {
    font-size: 1.15rem;
  }

  h3 a:hover {
    color: ${token.goldDeep};
  }
`;

export const CartItemMeta = styled.p`
  font-size: 0.88rem;
  color: ${token.inkSoft};
  margin-top: 4px;
`;

export const CartItemPhoto = styled.p`
  font-size: 0.8rem;
  color: ${token.inkSoft};
  margin-top: 2px;
`;

export const CartRemove = styled.button`
  background: none;
  border: 0;
  padding: 0;
  margin-top: 10px;
  cursor: pointer;
  font-size: 0.82rem;
  color: ${token.inkSoft};
  text-decoration: underline;
  font-family: ${token.sans};

  &:hover {
    color: ${token.ink};
  }
`;

export const CartQty = styled.div`
  display: inline-flex;
  align-items: center;
  gap: 14px;
  border: 1px solid ${token.line};
  border-radius: 999px;
  padding: 6px 14px;

  button {
    background: none;
    border: 0;
    cursor: pointer;
    font-size: 1.1rem;
    line-height: 1;
    color: ${token.ink};
    width: 18px;
    font-family: ${token.sans};
  }

  span {
    min-width: 16px;
    text-align: center;
    font-weight: 600;
  }
`;

export const CartItemPrice = styled.div`
  font-family: ${token.serif};
  font-weight: 600;
  font-size: 1.1rem;
  min-width: 64px;
  text-align: right;
`;

export const CartSummary = styled.aside`
  position: sticky;
  top: 96px;
  background: ${token.bgSoft};
  border: 1px solid ${token.line};
  border-radius: ${token.radiusLg};
  padding: 28px;

  h3 {
    font-size: 1.25rem;
    margin-bottom: 18px;
  }

  ${tablet} {
    position: static;
  }
`;

export const SummaryRow = styled.div`
  display: flex;
  justify-content: space-between;
  padding: 10px 0;
  font-size: 0.95rem;
  color: ${token.inkSoft};
`;

export const SummaryTotal = styled(SummaryRow)`
  border-top: 1px solid ${token.line};
  margin-top: 8px;
  padding-top: 16px;
  color: ${token.ink};
  font-family: ${token.serif};
  font-size: 1.2rem;
  font-weight: 600;
`;

export const CartCheckout = styled.button`
  width: 100%;
  margin-top: 18px;
`;

export const CartClear = styled.button`
  width: 100%;
  background: none;
  border: 0;
  margin-top: 12px;
  cursor: pointer;
  font-size: 0.82rem;
  color: ${token.inkSoft};
  text-decoration: underline;
  font-family: ${token.sans};

  &:hover {
    color: ${token.ink};
  }

  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
`;

export const CartError = styled.p`
  margin-top: 12px;
  font-size: 0.85rem;
  color: ${token.danger};
  text-align: center;
`;
