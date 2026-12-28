"use client";

import styled from "@emotion/styled";
import { useTranslations } from "next-intl";
import { revealStyles } from "@/components/Reveal";

/**
 * Design tokens, inlined so this component is fully self-contained and does
 * not depend on the `:root` custom properties declared in globals.css. The
 * font stacks reference the next/font CSS variables, which are set on the
 * <html> element by app/layout.tsx (not by global CSS).
 */
const token = {
  bgSoft: "#fffdf9",
  ink: "#2b2620",
  inkSoft: "#6b6256",
  line: "#e6ddcf",
  maxw: "1140px",
  serif: "var(--font-fraunces), Georgia, serif",
  sans: "var(--font-inter), system-ui, sans-serif",
};

const mobile = "@media (max-width: 900px)";

const VALUES = [
  { titleKey: "solidMetal", subKey: "solidMetalSub" },
  { titleKey: "handFinished", subKey: "handFinishedSub" },
  { titleKey: "photoAccurate", subKey: "photoAccurateSub" },
  { titleKey: "promise", subKey: "promiseSub" },
] as const;

const Section = styled.section`
  border-top: 1px solid ${token.line};
  border-bottom: 1px solid ${token.line};
  background: ${token.bgSoft};
`;

const Container = styled.div`
  width: 100%;
  max-width: ${token.maxw};
  margin: 0 auto;
  padding: 0 24px;
`;

const Grid = styled.div`
  display: grid;
  grid-template-columns: repeat(4, 1fr);

  ${mobile} {
    grid-template-columns: repeat(2, 1fr);
  }
`;

const Value = styled.div`
  ${revealStyles}
  padding: 26px 18px;
  text-align: center;
  border-right: 1px solid ${token.line};
  font-family: ${token.sans};

  &:last-child {
    border-right: 0;
  }

  strong {
    display: block;
    font-family: ${token.serif};
    font-weight: 600;
    font-size: 1.1rem;
    color: ${token.ink};
    margin-bottom: 4px;
  }

  span {
    font-size: 0.85rem;
    color: ${token.inkSoft};
  }

  ${mobile} {
    &:nth-of-type(2) {
      border-right: 0;
    }

    &:nth-of-type(-n + 2) {
      border-bottom: 1px solid ${token.line};
    }
  }
`;

export function ValueStrip() {
  const t = useTranslations("valueStrip");
  return (
    <Section>
      <Container>
        <Grid>
          {VALUES.map((v) => (
            <Value key={v.titleKey} data-reveal>
              <strong>{t(v.titleKey)}</strong>
              <span>{t(v.subKey)}</span>
            </Value>
          ))}
        </Grid>
      </Container>
    </Section>
  );
}
