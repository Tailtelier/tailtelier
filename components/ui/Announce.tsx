"use client";

import styled from "@emotion/styled";

/**
 * The site-wide announcement bar pinned to the very top of the layout —
 * formerly the `.announce` utility class in globals.css. Colours match the
 * home page's night tone (`lib/home-theme.ts`).
 */
export const Announce = styled.div`
  background: #211a15;
  color: #f4ece2;
  text-align: center;
  font-family: var(--font-figtree), system-ui, sans-serif;
  font-size: 0.84rem;
  font-weight: 500;
  letter-spacing: 0.02em;
  padding: 10px 16px;
`;
