"use client";

import styled from "@emotion/styled";
import { salon } from "@/components/salonTokens";

const small = "@media (max-width: 640px)";

export const Section = styled.section`
  padding: 88px 0;
  background: ${salon.bg};

  ${small} {
    padding: 60px 0;
  }
`;

export const SectionHead = styled("div", {
  shouldForwardProp: (prop) => prop !== "$align",
})<{ $align?: "center" | "left" }>`
  max-width: 640px;
  text-align: ${(p) => (p.$align === "left" ? "left" : "center")};
  margin: ${(p) => (p.$align === "left" ? "0 0 36px" : "0 auto 52px")};

  h2 {
    font-family: ${salon.serif};
    font-weight: 400;
    font-size: clamp(1.9rem, 3vw, 2.55rem);
    color: ${salon.ink};

    em {
      font-style: italic;
      color: ${salon.accent};

      &:lang(zh-TW) {
        font-style: normal;
      }
    }
  }
`;

export const SectionSub = styled.p`
  color: ${salon.inkSoft};
  margin-top: 14px;
  font-size: 1rem;
  line-height: 1.65;
`;
