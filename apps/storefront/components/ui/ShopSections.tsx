"use client";

import styled from "@emotion/styled";
import { Section } from "@/components/ui/Section";

/**
 * Shop-page section variants. The hero and the product list sit flush against
 * each other, so they extend the shared <Section> to trim the padding between
 * them instead of using the default standalone spacing.
 *
 * The trimmed values are repeated inside the mobile breakpoint on purpose:
 * <Section>'s own `@media (max-width: 640px)` rule re-emits the `padding`
 * shorthand, which otherwise resets the side we trimmed back to 64px. The
 * override has to live in the same breakpoint to win the cascade.
 */
const mobile = "@media (max-width: 640px)";

/** Hero band — no bottom padding, since the product list follows immediately. */
export const ShopHero = styled(Section)`
  padding-bottom: 0;

  ${mobile} {
    padding-bottom: 0;
  }

  h1 {
    font-size: clamp(2.2rem, 4.4vw, 3.2rem);
  }
`;

/** Product list — tightened top padding to sit close under the hero. */
export const ShopList = styled(Section)`
  padding-top: 12px;

  ${mobile} {
    padding-top: 8px;
  }
`;

/** Home-page #shop band transitioning smoothly out of the pinned scroll stage. */
export const HomeShopSection = styled(Section)`
  padding-top: 32px;

  ${mobile} {
    padding-top: 24px;
  }
`;
