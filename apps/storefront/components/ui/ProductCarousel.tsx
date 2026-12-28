"use client";

import styled from "@emotion/styled";

/**
 * Layout for every keepsake listing: the home-page collection
 * (`components/Shop.tsx`), the shop index (`app/shop/page.tsx`), and the "More
 * keepsakes" band on the product detail page (`app/shop/[slug]/page.tsx`).
 *
 * Four columns on desktop, two on tablet — but on mobile it becomes a
 * swipeable, scroll-snapping carousel instead of a single tall column, so the
 * collection reads as a compact row the visitor flicks through rather than a
 * long vertical list.
 *
 * Pure CSS: native overflow scrolling plus CSS scroll-snap, so it needs no
 * JavaScript and degrades to an ordinary horizontal scroll where snap is
 * unsupported. Tokens/breakpoints mirror `productCard` so the two stay in
 * step.
 */
const tablet = "@media (max-width: 900px)";
const mobile = "@media (max-width: 640px)";

export const ProductCarousel = styled("div", {
  shouldForwardProp: (prop) => prop !== "$columns",
})<{ $columns?: 3 | 4 }>`
  display: grid;
  grid-template-columns: repeat(${(p) => p.$columns ?? 4}, 1fr);
  gap: 24px;

  ${tablet} {
    grid-template-columns: repeat(2, 1fr);
  }

  ${mobile} {
    display: flex;
    gap: 16px;
    /* Bleed past the container's 24px gutter so cards scroll edge to edge;
       the matching inner padding (and scroll-padding) keeps the first and
       last snap positions aligned to the gutter. */
    margin: 0 -24px;
    padding: 4px 24px 16px;
    overflow-x: auto;
    scroll-snap-type: x mandatory;
    scroll-padding: 0 24px;
    -webkit-overflow-scrolling: touch;
    /* Hide the scrollbar — the partially visible next card signals there is
       more to swipe. */
    scrollbar-width: none;

    &::-webkit-scrollbar {
      display: none;
    }

    /* Each card takes ~85% of the viewport so the next one peeks in. */
    > * {
      flex: 0 0 85%;
      scroll-snap-align: start;
    }
  }
`;
