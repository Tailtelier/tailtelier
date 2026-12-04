"use client";

import styled from "@emotion/styled";

/**
 * Layout primitives for the order detail page (app/orders/[id]/page.tsx).
 * Extracted from the former `.order-*` rules in globals.css into reusable
 * Emotion styled components, per the project convention that component-scoped
 * styling lives in `styled` components rather than global CSS.
 *
 * Design tokens are inlined so these components are self-contained and do not
 * depend on the `:root` custom properties declared in globals.css — matching
 * the approach used by the sibling order pages. The font stacks reference the
 * next/font CSS variables set on the <html> element by app/layout.tsx.
 */
const token = {
  bg: "#f7f3ec",
  ink: "#2b2620",
  inkSoft: "#6b6256",
  line: "#e6ddcf",
  card: "#ffffff",
  shadowSm: "0 8px 24px -16px rgba(43, 38, 32, 0.4)",
  radius: "18px",
  serif: "var(--font-fraunces), Georgia, serif",
};

const tablet = "@media (max-width: 900px)";

// Page container — narrower than the global `.container` to keep the order
// summary and conversation comfortably readable.
export const OrderPage = styled.div`
  width: 100%;
  max-width: 980px;
  margin: 0 auto;
  padding: 0 24px;
`;

export const OrderHeader = styled.header`
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 20px;
  flex-wrap: wrap;
  margin: 12px 0 32px;
`;

export const OrderMeta = styled.p`
  color: ${token.inkSoft};
  font-size: 0.92rem;
  margin-top: 6px;
  margin-bottom: 20px;
`;

export const OrderGrid = styled.div`
  display: grid;
  grid-template-columns: 0.75fr 1.25fr;
  gap: 32px;
  align-items: start;

  ${tablet} {
    grid-template-columns: 1fr;
    gap: 40px;
  }

  /* Grid items default to min-width: auto and won't shrink below their
     content's intrinsic width — the conversation column's composer row would
     otherwise force the whole page wider than a phone viewport. */
  & > * {
    min-width: 0;
  }
`;

export const OrderSummary = styled.div`
  background: ${token.card};
  border: 1px solid ${token.line};
  border-radius: ${token.radius};
  padding: 24px;
  box-shadow: ${token.shadowSm};
`;

// Shared section heading for the summary and conversation panels.
export const OrderSectionTitle = styled.h2`
  font-size: 1.3rem;
  margin-bottom: 14px;
`;

export const OrderItems = styled.ul`
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 12px;

  li {
    display: flex;
    justify-content: space-between;
    gap: 12px;
    font-size: 0.95rem;
  }
`;

// The left side of an order line — the uploaded photo thumbnail (when present)
// next to the item description — so the price stays right-aligned via the li's
// space-between.
export const OrderItemMain = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
`;

// Thumbnail of the customer's uploaded photo, sized large enough to actually
// recognise the pet, and linking to the full image so it can be opened or
// downloaded.
export const OrderItemThumb = styled.a`
  display: block;
  flex-shrink: 0;
  width: 72px;
  height: 72px;
  border-radius: 10px;
  overflow: hidden;
  border: 1px solid ${token.line};
  transition: opacity 0.15s, border-color 0.15s;

  &:hover {
    opacity: 0.9;
    border-color: ${token.ink};
  }

  img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
  }
`;

export const OrderTotal = styled.p`
  display: flex;
  justify-content: space-between;
  margin-top: 18px;
  padding-top: 16px;
  border-top: 1px solid ${token.line};
  font-family: ${token.serif};
  font-size: 1.1rem;
`;

export const OrderShip = styled.p`
  color: ${token.inkSoft};
  font-size: 0.9rem;
  margin-top: 12px;
`;
