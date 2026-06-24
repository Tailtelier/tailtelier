"use client";

import styled from "@emotion/styled";

/**
 * The site-wide announcement bar pinned to the very top of the layout —
 * formerly the `.announce` utility class in globals.css. Reuses the `--*`
 * design tokens from `:root`.
 */
export const Announce = styled.div`
  background: var(--ink);
  color: var(--bg);
  text-align: center;
  font-size: 0.8rem;
  letter-spacing: 0.06em;
  padding: 9px 16px;
`;
