"use client";

import styled from "@emotion/styled";
import { Section } from "@/components/ui/Section";

/**
 * Shop-page section variants. The hero and the product list sit flush against
 * each other, so they extend the shared <Section> to trim the padding between
 * them instead of using the default standalone spacing.
 */

/** Hero band — no bottom padding, since the product list follows immediately. */
export const ShopHero = styled(Section)`
  padding-bottom: 0;

  h1 {
    font-size: clamp(2.2rem, 4.4vw, 3.2rem);
  }
`;

/** Product list — tightened top padding to sit close under the hero. */
export const ShopList = styled(Section)`
  padding-top: 12px;
`;
