"use client";

import styled from "@emotion/styled";

/**
 * The small uppercase kicker that sits above a section heading — formerly the
 * `.eyebrow` utility class in globals.css. Kept in one place so the kicker
 * styling stays in sync everywhere it appears (shop, cart, order, and
 * confirmation pages). Reuses the `--*` design tokens from `:root`.
 *
 * Rendered as a <p> by default; a consumer that needs a different element can
 * pass `as`. Inside `SectionHead` the bottom margin is tightened — that
 * override lives in components/Section.tsx, which targets this component.
 */
export const Eyebrow = styled.p`
  font-family: var(--sans);
  text-transform: uppercase;
  letter-spacing: 0.18em;
  font-size: 0.72rem;
  font-weight: 600;
  color: var(--gold-deep);
  margin-bottom: 14px;
`;
