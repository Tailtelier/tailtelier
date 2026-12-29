"use client";

import Image from "next/image";
import styled from "@emotion/styled";
import { useTranslations } from "next-intl";
import { revealStyles } from "@/components/Reveal";
import { salon } from "./salonTokens";

const tablet = "@media (max-width: 900px)";
const mobile = "@media (max-width: 640px)";

const Section = styled.section`
  padding: 96px 0;
  background: ${salon.bgElevated};
  border-top: 1px solid ${salon.line};
  border-bottom: 1px solid ${salon.line};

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

const Grid = styled.div`
  display: grid;
  grid-template-columns: 1.05fr 0.95fr;
  gap: 64px;
  align-items: center;

  ${tablet} {
    grid-template-columns: 1fr;
    gap: 40px;
  }
`;

const Copy = styled.div`
  ${revealStyles}
`;

const Title = styled.h2`
  font-family: ${salon.serif};
  font-weight: 400;
  font-size: clamp(2rem, 3.6vw, 2.85rem);
  margin-bottom: 20px;
  color: ${salon.ink};
`;

const Paragraph = styled.p`
  font-family: ${salon.sans};
  color: ${salon.inkSoft};
  margin-bottom: 16px;
  max-width: 540px;
  font-size: 0.98rem;
  line-height: 1.68;
`;

const Specs = styled.dl`
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 20px;
  margin-top: 32px;
  padding-top: 24px;
  border-top: 1px solid ${salon.line};

  ${mobile} {
    gap: 14px;
  }

  @media (max-width: 359px) {
    grid-template-columns: 1fr;
  }
`;

const SpecItem = styled.div`
  dt {
    font-family: ${salon.serif};
    font-size: clamp(1.1rem, 4.2vw, 1.55rem);
    font-weight: 400;
    color: ${salon.accent};
    font-variant-numeric: tabular-nums;
    margin-bottom: 4px;
  }

  dd {
    font-family: ${salon.sans};
    font-size: 0.84rem;
    line-height: 1.45;
    color: ${salon.inkSoft};

    ${mobile} {
      font-size: 0.78rem;
    }
  }
`;

const StudyPanel = styled.div`
  ${revealStyles}
  background: ${salon.card};
  border: 1px solid ${salon.line};
  border-radius: ${salon.radius};
  overflow: hidden;
  box-shadow: ${salon.shadowSm};

  ${tablet} {
    order: -1;
  }
`;

const StudyPhoto = styled.div`
  position: relative;
  aspect-ratio: 4 / 3;
  width: 100%;
  background: #efe7da;

  img {
    object-fit: cover;
  }
`;

const QuoteBand = styled.blockquote`
  padding: 28px 28px 26px;
  border-top: 1px solid ${salon.line};

  p {
    font-family: ${salon.serif};
    font-size: 1.35rem;
    line-height: 1.32;
    color: ${salon.ink};
    margin-bottom: 12px;
  }

  footer {
    font-family: ${salon.sans};
    font-size: 0.84rem;
    color: ${salon.inkSoft};
  }
`;

export function About() {
  const t = useTranslations("about");
  return (
    <Section id="about">
      <Container>
        <Grid>
          <Copy data-reveal>
            <Title>{t("title")}</Title>
            <Paragraph>{t("paragraph1")}</Paragraph>
            <Paragraph>{t("paragraph2")}</Paragraph>
            <Specs>
              <SpecItem>
                <dt>{t("specs.metalsValue")}</dt>
                <dd>{t("specs.metalsLabel")}</dd>
              </SpecItem>
              <SpecItem>
                <dt>{t("specs.proofingValue")}</dt>
                <dd>{t("specs.proofingLabel")}</dd>
              </SpecItem>
              <SpecItem>
                <dt>{t("specs.formsValue")}</dt>
                <dd>{t("specs.formsLabel")}</dd>
              </SpecItem>
            </Specs>
          </Copy>
          <StudyPanel data-reveal>
            <StudyPhoto>
              <Image
                src="/collar-tags/peanut-disc-materials-studio.jpg"
                alt="Stainless steel and golden brass engraved pet collar tags side by side"
                fill
                sizes="(max-width: 900px) 100vw, 45vw"
              />
            </StudyPhoto>
            <QuoteBand>
              <p>&ldquo;{t("quote")}&rdquo;</p>
              <footer>{t("quoteAttribution")}</footer>
            </QuoteBand>
          </StudyPanel>
        </Grid>
      </Container>
    </Section>
  );
}
