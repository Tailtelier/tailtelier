"use client";

import styled from "@emotion/styled";
import { useTranslations } from "next-intl";

import { copperPlate, proof } from "@/lib/proof-theme";
import { ProofWrap } from "@/components/ui/Proof";

const Field = styled.section`
  background: ${copperPlate};
  padding: clamp(88px, 12vw, 160px) 0;
  color: ${proof.ink};
`;

const Inner = styled.div`
  max-width: 50rem;
  margin: 0 auto;
  text-align: center;
`;

const Title = styled.h2`
  font-family: ${proof.text};
  font-style: italic;
  font-weight: 400;
  font-size: 1.2rem;
  margin-bottom: clamp(28px, 3vw, 40px);
`;

// The studio's own line, engraved large: the quiet centre of the page.
const Quote = styled.blockquote`
  margin: 0 0 clamp(32px, 4vw, 48px);

  p {
    font-family: ${proof.display};
    font-optical-sizing: auto;
    font-style: italic;
    font-weight: 400;
    font-size: clamp(2rem, 4.6vw, 4.1rem);
    line-height: 1.08;
    letter-spacing: -0.012em;
    text-wrap: balance;
  }
`;

const Body = styled.p`
  font-family: ${proof.text};
  font-size: 1.14rem;
  line-height: 1.7;
  max-width: 36em;
  margin: 0 auto;
`;

export function Memorial() {
  const t = useTranslations("home.memorial");
  return (
    <Field aria-labelledby="memorial-title">
      <ProofWrap>
        <Inner>
          <Title id="memorial-title">{t("title")}</Title>
          <Quote>
            <p>{t("quote")}</p>
          </Quote>
          <Body>{t("body")}</Body>
        </Inner>
      </ProofWrap>
    </Field>
  );
}
