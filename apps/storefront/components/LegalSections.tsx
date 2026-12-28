"use client";

import styled from "@emotion/styled";
import { Section } from "@/components/ui/Section";

/**
 * Layout primitives for the long-form legal pages (privacy, terms). The hero
 * band and the prose body sit flush together, so they extend the shared
 * <Section> to trim the padding between them — the same pattern the shop pages
 * use (see components/ShopSections.tsx).
 *
 * Design tokens are inlined so this component is self-contained and does not
 * depend on the `:root` custom properties declared in globals.css. The font
 * stacks reference the next/font CSS variables set on <html> by app/layout.tsx.
 */
const token = {
  bgSoft: "#16181c",
  ink: "#f2f0ec",
  inkSoft: "#a7a39b",
  line: "rgba(242, 240, 236, 0.13)",
  gold: "#c9b896",
  goldDeep: "#c9b896",
  radiusLg: "14px",
  serif: "var(--font-display), Georgia, serif",
  sans: "var(--font-sans), system-ui, sans-serif",
};

const mobile = "@media (max-width: 640px)";

/** Hero band — no bottom padding, since the prose body follows immediately. */
export const LegalHero = styled(Section)`
  padding-bottom: 0;

  ${mobile} {
    padding-bottom: 0;
  }

  h1 {
    font-size: clamp(2.2rem, 4.4vw, 3.2rem);
  }
`;

/** Prose body — tightened top padding to sit close under the hero. */
export const LegalBody = styled(Section)`
  padding-top: 40px;

  ${mobile} {
    padding-top: 24px;
  }
`;

/** A small "last updated" line that sits under the page heading. */
export const Updated = styled.p`
  margin-top: 14px;
  font-size: 0.9rem;
  color: ${token.inkSoft};
`;

/**
 * The styled prose container for legal copy. Constrains the measure for
 * readability and styles the raw heading/paragraph/list elements the page
 * passes in as children, so the page bodies can be written as plain JSX.
 */
export const Prose = styled.div`
  max-width: 68ch;
  color: ${token.ink};
  font-size: 1rem;
  line-height: 1.75;

  h2 {
    font-family: ${token.serif};
    font-size: clamp(1.45rem, 2.4vw, 1.75rem);
    margin: 48px 0 14px;
    padding-top: 28px;
    border-top: 1px solid ${token.line};
  }

  h2:first-of-type {
    margin-top: 8px;
    padding-top: 0;
    border-top: 0;
  }

  h3 {
    font-family: ${token.serif};
    font-size: 1.15rem;
    margin: 28px 0 10px;
  }

  p {
    color: ${token.inkSoft};
    margin: 0 0 16px;
  }

  ul {
    list-style: none;
    margin: 0 0 18px;
    padding: 0;
    display: grid;
    gap: 10px;
  }

  li {
    position: relative;
    padding-left: 24px;
    color: ${token.inkSoft};
  }

  li::before {
    content: "✦";
    position: absolute;
    left: 0;
    top: 0;
    color: ${token.gold};
    font-size: 0.8rem;
    line-height: 1.9;
  }

  strong {
    color: ${token.ink};
    font-weight: 600;
  }

  a {
    color: ${token.goldDeep};
    text-decoration: underline;
    text-underline-offset: 3px;
    transition: color 0.15s ease;
  }

  a:hover {
    color: ${token.ink};
  }
`;
