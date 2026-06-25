"use client";

import styled from "@emotion/styled";
import { Eyebrow } from "@/components/ui/Eyebrow";

/**
 * Reusable section primitives, shared by every full-width content band on the
 * site (the home-page sections, the shop/cart/order pages, …). These replace
 * the old `.section` / `.section-head` / `.section-sub` global classes so the
 * spacing and head layout live in one styled component instead of being
 * duplicated as utility classes.
 *
 * Design tokens are inlined so the component is self-contained and does not
 * depend on the `:root` custom properties declared in globals.css. The font
 * stacks reference the next/font CSS variables set on <html> by app/layout.tsx.
 */
const token = {
  inkSoft: "#6b6256",
  serif: "var(--font-fraunces), Georgia, serif",
};

const small = "@media (max-width: 640px)";

/**
 * A full-width content band with the standard vertical rhythm. It is a plain
 * styled component, so a consumer that needs different spacing can extend it
 * with `styled(Section)` (e.g. the shop hero/list, which sit flush together)
 * rather than threading padding through props.
 */
export const Section = styled.section`
  padding: 92px 0;

  ${small} {
    padding: 64px 0;
  }
`;

/**
 * The heading block at the top of a section. Centered by default; pass
 * `align="left"` for the left-aligned variant used on the shop/cart pages.
 */
export const SectionHead = styled.div<{ $align?: "center" | "left" }>`
  max-width: 620px;
  text-align: ${(p) => (p.$align === "left" ? "left" : "center")};
  margin: ${(p) => (p.$align === "left" ? "0 0 36px" : "0 auto 52px")};

  ${Eyebrow} {
    margin-bottom: 12px;
  }

  h2 {
    font-family: ${token.serif};
    font-size: clamp(2rem, 3.6vw, 2.75rem);
  }
`;

/** The supporting sub-heading paragraph below a section title. */
export const SectionSub = styled.p`
  color: ${token.inkSoft};
  margin-top: 14px;
  font-size: 1.05rem;
`;
