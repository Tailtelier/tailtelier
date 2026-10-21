"use client";

import { css } from "@emotion/react";
import styled from "@emotion/styled";
import { Link } from "@/i18n/navigation";
import { paperGrain, proof } from "@/lib/proof-theme";

/**
 * Styled primitives for the landing page's engraver's-proof world: a sheet of
 * rag paper, the embossed plate-mark a press leaves on it, ink printed into
 * that plate, pencil marginalia and the engraved-label buttons.
 */

/** The page column for proof sections (wider than the storefront's 1140px). */
export const ProofWrap = styled.div`
  width: 100%;
  max-width: ${proof.maxw};
  margin: 0 auto;
  padding: 0 24px;

  @media (max-width: 640px) {
    padding: 0 16px;
  }
`;

const sheetStyles = css`
  position: relative;
  background-color: ${proof.paperHi};
  background-image: ${paperGrain};
  color: ${proof.ink};
  box-shadow: 0 1px 2px rgba(60, 28, 12, 0.18),
    0 28px 50px -30px rgba(60, 28, 12, 0.55);
`;

/** A sheet of rag paper resting on whatever field sits below it. */
export const Sheet = styled.div`
  ${sheetStyles}
`;

/** A whole sheet that is itself a link (a proof you can pick up). */
export const SheetLink = styled(Link)`
  ${sheetStyles}
  display: block;

  &:focus-visible {
    outline: 2px solid ${proof.ink};
    outline-offset: 4px;
  }
`;

/**
 * The plate-mark: the bevelled depression an intaglio press leaves around the
 * printed area. Light catches the upper-left lip, shadow sits in the lower-right.
 */
export const PlateMark = styled.div`
  position: relative;
  background: ${proof.plate};
  border: 1px solid rgba(36, 25, 19, 0.14);
  box-shadow: inset 1px 1px 0 rgba(255, 255, 255, 0.75),
    inset -1px -1px 0 rgba(36, 25, 19, 0.1), 1px 1px 0 rgba(255, 255, 255, 0.7),
    -1px -1px 0 rgba(36, 25, 19, 0.08);
  overflow: hidden;
  isolation: isolate;
`;

/**
 * A photograph printed into the plate as sepia ink: desaturated, warmed and
 * multiplied into the paper so the paper's own tone shows through the lights.
 * Wrap a `next/image` with `fill` in it.
 */
export const PrintedImage = styled.div<{ $position?: string }>`
  position: absolute;
  inset: 10px;

  img {
    object-fit: cover;
    object-position: ${(p) => p.$position ?? "center"};
    filter: grayscale(1) sepia(0.55) contrast(1.6) brightness(1.1);
    mix-blend-mode: multiply;
  }
`;

/** A photograph mounted in the plate in full colour (the studio's own shots). */
export const MountedImage = styled.div<{ $position?: string }>`
  position: absolute;
  inset: 10px;

  img {
    object-fit: cover;
    object-position: ${(p) => p.$position ?? "center"};
  }
`;

/** Pencil marginalia: a light italic in graphite. */
export const Pencil = styled.span`
  font-family: ${proof.text};
  font-style: italic;
  font-weight: 300;
  color: ${proof.graphite};
  letter-spacing: 0.01em;
`;

/** Engraved-label button, as a locale-aware link. */
export const InkButton = styled(Link, {
  shouldForwardProp: (prop) => prop !== "$tone",
})<{ $tone?: "ink" | "copper" }>`
  display: inline-flex;
  align-items: center;
  gap: 12px;
  padding: 16px 26px 15px;
  border-radius: 2px;
  font-family: ${proof.text};
  font-weight: 500;
  font-size: 1.02rem;
  letter-spacing: 0.04em;
  white-space: nowrap;
  background: ${(p) => (p.$tone === "copper" ? proof.copper : proof.ink)};
  color: ${(p) => (p.$tone === "copper" ? proof.ink : proof.paperHi)};
  transition: background 0.25s ease, color 0.25s ease;

  svg {
    transition: transform 0.35s cubic-bezier(0.16, 1, 0.3, 1);
  }

  &:hover {
    background: ${(p) => (p.$tone === "copper" ? proof.copperHi : proof.copperDeep)};
  }

  &:hover svg {
    transform: translateX(4px);
  }

  &:focus-visible {
    outline: 2px solid currentColor;
    outline-offset: 4px;
  }
`;

/** An inline text link with an engraved underline. */
export const RuleLink = styled(Link)`
  font-family: ${proof.text};
  font-size: 1.02rem;
  color: inherit;
  text-decoration: underline;
  text-decoration-thickness: 1px;
  text-underline-offset: 6px;
  text-decoration-color: currentColor;
  transition: text-underline-offset 0.25s ease;

  &:hover {
    text-underline-offset: 9px;
  }

  &:focus-visible {
    outline: 2px solid currentColor;
    outline-offset: 4px;
  }
`;
