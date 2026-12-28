"use client";

import styled from "@emotion/styled";
import { Section } from "@/components/ui/Section";

/**
 * Design tokens are inlined so this component is self-contained and does not
 * depend on the `:root` custom properties declared in globals.css.
 */
const token = {
  bgSoft: "#281a14",
  line: "rgba(230, 217, 195, 0.16)",
};

/**
 * The "More keepsakes" band below the product detail — extends the shared
 * <Section> with a tinted, top-bordered backdrop to set it apart.
 */
export const RelatedSection = styled(Section)`
  background: ${token.bgSoft};
  border-top: 1px solid ${token.line};
`;
