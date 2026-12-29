"use client";

import styled from "@emotion/styled";
import { useTranslations } from "next-intl";
import { revealStyles } from "@/components/Reveal";
import { salon } from "./salonTokens";

const tablet = "@media (max-width: 960px)";
const mobile = "@media (max-width: 640px)";

const STEP_KEYS = ["upload", "choose", "approve", "craft", "cherish"] as const;

const Section = styled.section`
  padding: 96px 0;
  background: ${salon.bg};

  ${mobile} {
    padding: 64px 0;
  }
`;

const Container = styled.div`
  width: 100%;
  max-width: ${salon.maxw};
  margin: 0 auto;
  padding: 0 28px;

  ${mobile} {
    padding: 0 18px;
  }
`;

const Head = styled.div`
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  max-width: 640px;
  margin-bottom: 48px;
`;

const Title = styled.h2`
  font-family: ${salon.serif};
  font-weight: 400;
  font-size: clamp(2rem, 3.6vw, 2.85rem);
  color: ${salon.ink};
`;

const Steps = styled.ol`
  list-style: none;
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  border-top: 1px solid rgba(206, 158, 86, 0.44);
  border-left: 1px solid ${salon.line};

  ${tablet} {
    grid-template-columns: repeat(2, 1fr);
  }

  ${mobile} {
    grid-template-columns: 1fr;
  }
`;

const Step = styled("li", {
  shouldForwardProp: (prop) => prop !== "$featured",
})<{ $featured?: boolean }>`
  ${revealStyles}
  padding: 28px 22px 32px;
  border-right: 1px solid ${salon.line};
  border-bottom: 1px solid ${salon.line};
  background: ${(p) => (p.$featured ? salon.card : salon.bgElevated)};
  box-shadow: ${(p) =>
    p.$featured ? `inset 0 2px 0 ${salon.accent}` : "none"};
  display: flex;
  flex-direction: column;
  gap: 10px;
  transition: background 0.2s ease;

  &:hover {
    background: ${salon.card};
  }

  h3 {
    font-family: ${salon.serif};
    font-weight: 400;
    font-size: 1.22rem;
    line-height: 1.2;
    color: ${salon.ink};
  }

  p {
    font-family: ${salon.sans};
    font-size: 0.88rem;
    line-height: 1.62;
    color: ${salon.inkSoft};
  }
`;

const StepNum = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-family: ${salon.mono};
  font-size: 0.74rem;
  letter-spacing: 0.1em;
  color: ${salon.accent};
  font-variant-numeric: tabular-nums;
  margin-bottom: 8px;
`;

const StepSealDot = styled.span`
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: ${salon.seal};
  box-shadow: 0 0 0 2px rgba(184, 80, 61, 0.24);
  flex-shrink: 0;
`;

export function Process() {
  const t = useTranslations("process");
  return (
    <Section id="process">
      <Container>
        <Head>
          <Title>{t("title")}</Title>
        </Head>
        <Steps>
          {STEP_KEYS.map((key, i) => {
            const isProofStep = key === "approve";
            return (
              <Step key={key} data-reveal $featured={isProofStep}>
                <StepNum>
                  <span>0{i + 1}</span>
                  {isProofStep ? <StepSealDot aria-hidden="true" /> : null}
                </StepNum>
                <h3>{t(`steps.${key}.title`)}</h3>
                <p>{t(`steps.${key}.text`)}</p>
              </Step>
            );
          })}
        </Steps>
      </Container>
    </Section>
  );
}
