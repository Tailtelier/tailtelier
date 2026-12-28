"use client";

import styled from "@emotion/styled";
import { useTranslations } from "next-intl";
import { FAQS } from "@/lib/faq";

/**
 * Design tokens, inlined so this component is fully self-contained and does
 * not depend on the `:root` custom properties declared in globals.css. The
 * font stacks reference the next/font CSS variables, which are set on the
 * <html> element by app/layout.tsx (not by global CSS).
 */
const token = {
  inkSoft: "#6b6256",
  line: "#e6ddcf",
  goldDeep: "#8a6d3f",
  maxw: "1140px",
  serif: "var(--font-fraunces), Georgia, serif",
  sans: "var(--font-inter), system-ui, sans-serif",
};

const mobile = "@media (max-width: 900px)";
const small = "@media (max-width: 640px)";

const Section = styled.section`
  padding: 92px 0;

  ${small} {
    padding: 64px 0;
  }
`;

const Container = styled.div`
  width: 100%;
  max-width: ${token.maxw};
  margin: 0 auto;
  padding: 0 24px;
  display: grid;
  grid-template-columns: 0.8fr 1.2fr;
  gap: 48px;
  align-items: start;

  ${mobile} {
    grid-template-columns: 1fr;
    gap: 40px;
  }
`;

const Head = styled.div`
  text-align: left;
  margin: 0;
`;

const Title = styled.h2`
  font-family: ${token.serif};
  font-weight: 600;
  line-height: 1.1;
  letter-spacing: -0.01em;
  font-size: clamp(2rem, 3.6vw, 2.75rem);
`;

const Accordion = styled.div`
  details {
    border-bottom: 1px solid ${token.line};
    padding: 6px 0;
  }

  details:first-of-type {
    border-top: 1px solid ${token.line};
  }

  summary {
    cursor: pointer;
    list-style: none;
    padding: 18px 0;
    gap: 16px;
    font-family: ${token.serif};
    font-size: 1.12rem;
    font-weight: 500;
    display: flex;
    justify-content: space-between;
    align-items: center;
    transition: color 0.15s ease;
  }

  summary:hover {
    color: ${token.goldDeep};
  }

  summary:focus-visible {
    outline: 2px solid #b08d57;
    outline-offset: 2px;
    border-radius: 6px;
  }

  summary::-webkit-details-marker {
    display: none;
  }

  summary::after {
    content: "+";
    flex-shrink: 0;
    font-size: 1.4rem;
    line-height: 1;
    color: ${token.goldDeep};
    transition: transform 0.2s ease;
  }

  details[open] summary::after {
    transform: rotate(45deg);
  }

  @media (prefers-reduced-motion: reduce) {
    summary::after {
      transition: none;
    }
  }

  p {
    padding: 0 0 20px;
    color: ${token.inkSoft};
    max-width: 560px;
  }
`;

export function Faq() {
  const t = useTranslations("faq");
  return (
    <Section id="faq">
      <Container>
        <Head>
          <Title>{t("title")}</Title>
        </Head>
        <Accordion>
          {FAQS.map((item) => (
            <details key={item.key}>
              <summary>{t(`items.${item.key}.q`)}</summary>
              <p>{t(`items.${item.key}.a`)}</p>
            </details>
          ))}
        </Accordion>
      </Container>
    </Section>
  );
}
