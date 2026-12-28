"use client";

import styled from "@emotion/styled";

/**
 * Layout primitives for the product-detail page (`app/shop/[slug]`) — formerly
 * the `.detail-*` global classes. The medallion and buy form are their own
 * self-contained components (components/Medallion.tsx, components/BuyForm.tsx);
 * these cover the two-column grid and the info column's typography.
 *
 * Design tokens are inlined so the components are self-contained and do not
 * depend on the `:root` custom properties declared in globals.css. The serif
 * font stack references the next/font CSS variable set on <html> by
 * app/layout.tsx.
 */
const token = {
  inkSoft: "#6b6256",
  goldDeep: "#8a6d3f",
  line: "#e6ddcf",
  serif: "var(--font-fraunces), Georgia, serif",
};

/** Two-column grid: medallion on the left, info column on the right. */
export const DetailGrid = styled.div`
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 56px;
  align-items: start;

  @media (max-width: 900px) {
    grid-template-columns: 1fr;
    gap: 40px;
  }
`;

/** The right-hand info column, including the product title. */
export const DetailInfo = styled.div`
  min-width: 0;

  h1 {
    font-size: clamp(2rem, 4vw, 3rem);
    margin: 0 0 10px;
  }
`;

/** The short tagline below the product title. */
export const DetailTagline = styled.p`
  font-size: 1.15rem;
  color: ${token.inkSoft};
  margin-bottom: 16px;
`;

/** The "from $XX" price line; wrap the amount in <strong> to enlarge it. */
export const DetailPrice = styled.p`
  font-family: ${token.serif};
  font-size: 1.2rem;
  font-variant-numeric: tabular-nums;
  margin-bottom: 24px;

  strong {
    font-size: 1.5rem;
  }
`;

/** A paragraph of the product description copy. */
export const DetailCopy = styled.p`
  color: ${token.inkSoft};
  margin-bottom: 16px;
`;

/** The bulleted highlights list, each item marked with a gold ✦. */
export const DetailHighlights = styled.ul`
  list-style: none;
  margin-top: 28px;
  padding-top: 24px;
  border-top: 1px solid ${token.line};
  display: grid;
  gap: 12px;

  li {
    position: relative;
    padding-left: 28px;
    font-size: 0.95rem;
  }

  li::before {
    content: "✦";
    position: absolute;
    left: 0;
    color: ${token.goldDeep};
  }
`;
