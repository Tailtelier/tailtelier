"use client";

import styled from "@emotion/styled";
import { useTranslations } from "next-intl";

import { Newsletter } from "./Newsletter";

/**
 * Design tokens, inlined so this component is fully self-contained and does
 * not depend on the `:root` custom properties declared in globals.css. The
 * font stacks reference the next/font CSS variables, which are set on the
 * <html> element by app/layout.tsx (not by global CSS).
 */
const token = {
  bg: "#f7f3ec",
  ink: "#2b2620",
  radiusLg: "28px",
  shadow: "0 18px 40px -24px rgba(43, 38, 32, 0.45)",
  maxw: "1140px",
  serif: "var(--font-fraunces), Georgia, serif",
  sans: "var(--font-inter), system-ui, sans-serif",
};

const mobile = "@media (max-width: 640px)";

const Section = styled.section`
  padding: 92px 0;
  text-align: center;

  ${mobile} {
    padding: 64px 0;
  }
`;

const Container = styled.div`
  width: 100%;
  max-width: ${token.maxw};
  margin: 0 auto;
  padding: 0 24px;
`;

const Inner = styled.div`
  background: linear-gradient(135deg, #2b2620, #3a332a);
  color: ${token.bg};
  border-radius: ${token.radiusLg};
  padding: 64px 32px;
  box-shadow: ${token.shadow};

  ${mobile} {
    padding: 44px 22px;
  }
`;

const Title = styled.h2`
  font-family: ${token.serif};
  font-weight: 600;
  line-height: 1.1;
  letter-spacing: -0.01em;
  font-size: clamp(1.9rem, 3.4vw, 2.5rem);
  margin-bottom: 12px;
`;

const Lead = styled.p`
  font-family: ${token.sans};
  color: #d8cebd;
  max-width: 480px;
  margin: 0 auto 28px;
`;

const Fineprint = styled.p`
  font-family: ${token.sans};
  font-size: 0.78rem;
  color: #b5aa98;
  margin-top: 16px;
`;

export function CtaBand() {
  const t = useTranslations("ctaBand");
  return (
    <Section>
      <Container>
        <Inner>
          <Title>{t("title")}</Title>
          <Lead>{t("lead")}</Lead>
          <Newsletter />
          <Fineprint>{t("finePrint")}</Fineprint>
        </Inner>
      </Container>
    </Section>
  );
}
