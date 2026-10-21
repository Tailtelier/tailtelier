"use client";

import styled from "@emotion/styled";
import { useTranslations } from "next-intl";
import { FAQS } from "@/lib/faq";
import { paperGrain, proof } from "@/lib/proof-theme";
import { ProofWrap } from "@/components/ui/Proof";

const tablet = "@media (max-width: 900px)";

const Section = styled.section`
  background-color: ${proof.paperHi};
  background-image: ${paperGrain};
  padding: clamp(80px, 10vw, 128px) 0;
  scroll-margin-top: 72px;
`;

const Grid = styled.div`
  display: grid;
  grid-template-columns: minmax(0, 0.8fr) minmax(0, 1.2fr);
  gap: 40px clamp(40px, 6vw, 96px);
  align-items: start;

  ${tablet} {
    grid-template-columns: 1fr;
  }
`;

const Title = styled.h2`
  font-family: ${proof.display};
  font-optical-sizing: auto;
  font-weight: 500;
  font-size: clamp(2.1rem, 3.8vw, 3.4rem);
  line-height: 1.04;
  letter-spacing: -0.012em;
  color: ${proof.ink};
  text-wrap: balance;
`;

const Accordion = styled.div`
  border-top: 1px solid ${proof.ink};

  details {
    border-bottom: 1px solid ${proof.rule};
  }

  summary {
    cursor: pointer;
    list-style: none;
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 24px;
    padding: 22px 0;
    font-family: ${proof.display};
    font-weight: 500;
    font-size: clamp(1.18rem, 1.6vw, 1.38rem);
    line-height: 1.25;
    color: ${proof.ink};
    transition: color 0.2s ease;
  }

  summary:hover {
    color: ${proof.copperDeep};
  }

  summary:focus-visible {
    outline: 2px solid ${proof.ink};
    outline-offset: 4px;
  }

  summary::-webkit-details-marker {
    display: none;
  }

  /* An engraved plus that turns to a rule when open. */
  summary::after {
    content: "";
    flex-shrink: 0;
    width: 15px;
    height: 15px;
    background: linear-gradient(currentColor, currentColor) center / 15px 1.4px
        no-repeat,
      linear-gradient(currentColor, currentColor) center / 1.4px 15px no-repeat;
    transition: transform 0.4s cubic-bezier(0.16, 1, 0.3, 1);
  }

  details[open] summary::after {
    transform: rotate(45deg);
  }

  p {
    padding: 0 0 24px;
    font-family: ${proof.text};
    font-size: 1.08rem;
    line-height: 1.65;
    color: ${proof.inkSoft};
    max-width: 36em;
  }
`;

export function Faq() {
  const t = useTranslations("faq");
  return (
    <Section id="faq">
      <ProofWrap>
        <Grid>
          <Title>{t("title")}</Title>
          <Accordion>
            {FAQS.map((item) => (
              <details key={item.key}>
                <summary>{t(`items.${item.key}.q`)}</summary>
                <p>{t(`items.${item.key}.a`)}</p>
              </details>
            ))}
          </Accordion>
        </Grid>
      </ProofWrap>
    </Section>
  );
}
