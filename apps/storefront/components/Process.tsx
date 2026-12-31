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
  margin-bottom: 40px;
`;

const Title = styled.h2`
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
`;

const Steps = styled.ol`
  list-style: none;
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  border-top: 1px solid ${salon.lineStrong};
  border-left: 1px solid ${salon.line};

  ${tablet} {
    grid-template-columns: repeat(2, 1fr);
  }

  ${mobile} {
    grid-template-columns: 1fr;
  }
`;

const Step = styled.li`
  ${revealStyles}
  padding: 28px 24px 32px;
  border-right: 1px solid ${salon.line};
  border-bottom: 1px solid ${salon.line};
  background: ${salon.bgElevated};
  display: flex;
  flex-direction: column;
  gap: 10px;
  transition: opacity 0.48s ${salon.ease}, background 0.25s ${salon.ease};

  &:hover {
    background: ${salon.bgSoft};
  }

  h3 {
    font-family: ${salon.serif};
    font-weight: 400;
    font-size: 1.2rem;
    color: ${salon.ink};
  }

  p {
    font-family: ${salon.sans};
    font-size: 0.88rem;
    line-height: 1.6;
    color: ${salon.inkSoft};
  }
`;

const StepNum = styled.span`
  font-family: ${salon.mono};
  font-size: 0.74rem;
  letter-spacing: 0.1em;
  color: ${salon.accent};
  font-variant-numeric: tabular-nums;
  margin-bottom: 8px;
`;

export function Process() {
  const t = useTranslations("process");
  return (
    <Section id="process">
      <Container>
        <Head>
          <Title>
            {t.rich("titleRich", {
              em: (chunks) => <em>{chunks}</em>,
            })}
          </Title>
        </Head>
        <Steps>
          {STEP_KEYS.map((key, i) => (
            <Step key={key} data-reveal>
              <StepNum>0{i + 1}</StepNum>
              <h3>{t(`steps.${key}.title`)}</h3>
              <p>{t(`steps.${key}.text`)}</p>
            </Step>
          ))}
        </Steps>
      </Container>
    </Section>
  );
}
