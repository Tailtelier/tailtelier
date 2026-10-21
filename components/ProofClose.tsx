"use client";

import styled from "@emotion/styled";
import { useTranslations } from "next-intl";

import { proof } from "@/lib/proof-theme";
import { InkButton, ProofWrap, RuleLink } from "@/components/ui/Proof";
import { ArrowMark } from "./ProofMarks";

const tablet = "@media (max-width: 900px)";

const Field = styled.section`
  background: ${proof.ink};
  color: ${proof.onInk};
  padding: clamp(80px, 10vw, 128px) 0;
`;

const Grid = styled.div`
  display: grid;
  grid-template-columns: minmax(0, 1.4fr) minmax(0, 1fr);
  gap: 40px clamp(40px, 6vw, 96px);
  align-items: end;
  padding-top: clamp(28px, 3vw, 40px);
  border-top: 1px solid ${proof.ruleOnInk};

  ${tablet} {
    grid-template-columns: 1fr;
  }
`;

const Title = styled.h2`
  font-family: ${proof.display};
  font-optical-sizing: auto;
  font-weight: 500;
  font-size: clamp(2.3rem, 4.6vw, 4.1rem);
  line-height: 1.02;
  letter-spacing: -0.015em;
  color: ${proof.paperHi};
  text-wrap: balance;

  em {
    font-weight: 400;
    color: ${proof.copperHi};
  }
`;

const Side = styled.div`
  display: grid;
  gap: 22px;
  justify-items: start;

  p {
    font-family: ${proof.text};
    font-size: 1.1rem;
    line-height: 1.6;
    color: ${proof.onInkSoft};
    max-width: 30em;
  }
`;

const Order = styled(RuleLink)`
  color: ${proof.onInk};
`;

export function ProofClose() {
  const t = useTranslations("home.close");
  return (
    <Field>
      <ProofWrap>
        <Grid>
          <Title>
            {t("titleLead")} <em>{t("titleEm")}</em>
          </Title>
          <Side>
            <p>{t("lead")}</p>
            <InkButton href="/shop" $tone="copper">
              {t("cta")}
              <ArrowMark />
            </InkButton>
            <Order href="/orders">{t("order")}</Order>
          </Side>
        </Grid>
      </ProofWrap>
    </Field>
  );
}
