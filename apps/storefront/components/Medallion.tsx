"use client";

import type { ReactNode } from "react";
import styled from "@emotion/styled";

/**
 * The product-detail "medallion" — a round, engraved-disc rendering of a
 * keepsake's icon, mounted in a soft framed plinth with a small caption.
 * Replaces the old `.detail-art` / `.detail-medallion` / `.medallion-tag`
 * global classes (the unused `.medallion` / `.medallion-inner` hero variants
 * were dropped along with them).
 *
 * Design tokens are inlined so the component is self-contained and does not
 * depend on the `:root` custom properties declared in globals.css.
 */
const token = {
  bgSoft: "#fffdf9",
  line: "#e6ddcf",
  goldDeep: "#8a6d3f",
  radiusLg: "14px",
  shadow: "0 18px 40px -24px rgba(43, 38, 32, 0.34)",
  sans: "var(--font-sans), system-ui, sans-serif",
};

const tablet = "@media (max-width: 900px)";
const mobile = "@media (max-width: 640px)";

const Frame = styled.div`
  position: sticky;
  top: 84px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 18px;
  background: ${token.bgSoft};
  border: 1px solid ${token.line};
  border-radius: ${token.radiusLg};
  padding: 56px 32px;

  ${tablet} {
    position: static;
  }

  ${mobile} {
    /* Keep the medallion and its frame from forcing the single-column grid
       wider than the viewport (which pushed the copy off the right edge). */
    padding: 40px 24px;
  }
`;

const Disc = styled.div`
  width: 300px;
  height: 300px;
  border-radius: 50%;
  color: ${token.goldDeep};
  background: radial-gradient(circle at 32% 28%, #fffaf2, #ece2d2 70%, #e0d3bf);
  border: 1px solid rgba(176, 141, 87, 0.34);
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: ${token.shadow}, inset 0 1px 2px rgba(255, 253, 249, 0.8);

  svg {
    width: 55%;
    height: 55%;
  }

  ${mobile} {
    width: min(300px, 70vw);
    height: min(300px, 70vw);
  }
`;

const Tag = styled.span`
  font-family: ${token.sans};
  font-size: 0.72rem;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  color: ${token.goldDeep};
  font-weight: 600;
`;

/**
 * @param icon decorative keepsake artwork rendered inside the disc
 * @param tag  optional caption shown beneath the disc
 */
export function Medallion({ icon, tag }: { icon: ReactNode; tag?: ReactNode }) {
  return (
    <Frame aria-hidden="true">
      <Disc>{icon}</Disc>
      {tag ? <Tag>{tag}</Tag> : null}
    </Frame>
  );
}
