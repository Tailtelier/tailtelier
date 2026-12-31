"use client";

import Image from "next/image";
import styled from "@emotion/styled";
import { useTranslations } from "next-intl";
import { revealStyles } from "@/components/Reveal";
import { CornerTicks } from "@/components/ui/CornerTicks";
import { salon } from "./salonTokens";

const tablet = "@media (max-width: 960px)";
const mobile = "@media (max-width: 640px)";

const Section = styled.section`
  position: relative;
  overflow: hidden;
  padding: 112px 0 96px;
  background: ${salon.espressoCard};
  color: ${salon.espressoInk};
  border-top: 1px solid rgba(212, 183, 134, 0.22);
  border-bottom: 1px solid rgba(212, 183, 134, 0.22);

  ${tablet} {
    padding: 88px 0 76px;
  }

  ${mobile} {
    padding: 68px 0 60px;
  }
`;

const MacroBackdrop = styled.div`
  position: absolute;
  inset: 0;
  pointer-events: none;
  z-index: 0;

  img {
    object-fit: cover;
    object-position: 72% 48%;
    opacity: 0.5;
    filter: contrast(1.06) saturate(0.84);
  }

  ${tablet} {
    img {
      object-position: 60% 50%;
      opacity: 0.28;
    }
  }
`;

const EspressoScrim = styled.div`
  position: absolute;
  inset: 0;
  pointer-events: none;
  z-index: 1;
  background:
    linear-gradient(
      90deg,
      ${salon.espressoCard} 0%,
      rgba(43, 38, 32, 0.96) 36%,
      rgba(43, 38, 32, 0.72) 62%,
      rgba(43, 38, 32, 0.28) 100%
    ),
    linear-gradient(
      180deg,
      rgba(43, 38, 32, 0.62) 0%,
      rgba(43, 38, 32, 0) 20%,
      rgba(43, 38, 32, 0) 78%,
      rgba(43, 38, 32, 0.78) 100%
    );

  ${tablet} {
    background: linear-gradient(
      180deg,
      rgba(43, 38, 32, 0.88) 0%,
      rgba(43, 38, 32, 0.76) 55%,
      rgba(43, 38, 32, 0.92) 100%
    );
  }
`;

const Container = styled.div`
  position: relative;
  z-index: 2;
  width: 100%;
  max-width: ${salon.maxw};
  margin: 0 auto;
  padding: 0 28px;
  display: grid;
  grid-template-columns: minmax(0, 620px) minmax(0, 1fr);
  align-items: end;
  gap: 48px;

  ${tablet} {
    grid-template-columns: 1fr;
    gap: 32px;
  }

  ${mobile} {
    padding: 0 18px;
  }
`;

const EditorialCol = styled.div`
  ${revealStyles}
`;

const Title = styled.h2`
  font-family: ${salon.serif};
  font-weight: 400;
  font-size: clamp(2rem, 3.2vw, 2.75rem);
  line-height: 1.07;
  letter-spacing: -0.015em;
  margin-bottom: 22px;
  color: ${salon.espressoInk};

  em {
    font-style: italic;
    color: ${salon.espressoGold};

    &:lang(zh-TW) {
      font-style: normal;
    }
  }
`;

const Paragraph = styled.p`
  font-family: ${salon.sans};
  color: ${salon.espressoSoft};
  margin-bottom: 16px;
  max-width: 540px;
  font-size: 0.98rem;
  line-height: 1.7;
`;

const QuoteBand = styled.blockquote`
  margin: 28px 0 34px;
  padding: 20px 0;
  border-top: 1px solid rgba(212, 183, 134, 0.32);
  border-bottom: 1px solid rgba(212, 183, 134, 0.2);

  p {
    font-family: ${salon.serif};
    font-style: italic;
    font-weight: 400;
    font-size: clamp(1.32rem, 2.1vw, 1.56rem);
    line-height: 1.36;
    color: ${salon.espressoInk};
    margin-bottom: 10px;

    &:lang(zh-TW) {
      font-style: normal;
    }
  }

  footer {
    font-family: ${salon.sans};
    font-size: 0.84rem;
    color: ${salon.espressoMuted};
  }
`;

const Specs = styled.dl`
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 24px;
  padding-top: 4px;

  ${mobile} {
    grid-template-columns: 1fr;
    gap: 16px;
  }
`;

const SpecItem = styled.div`
  dt {
    font-family: ${salon.mono};
    font-size: 0.82rem;
    font-weight: 500;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: ${salon.espressoGold};
    font-variant-numeric: tabular-nums;
    margin-bottom: 6px;
  }

  dd {
    font-family: ${salon.mono};
    font-size: 0.72rem;
    line-height: 1.55;
    letter-spacing: 0.02em;
    color: ${salon.espressoMuted};
  }
`;

const MacroSpecBadge = styled.div`
  ${revealStyles}
  position: relative;
  justify-self: end;
  padding: 12px 18px;
  background: rgba(43, 38, 32, 0.74);
  backdrop-filter: blur(12px);
  border: 1px solid rgba(212, 183, 134, 0.34);
  border-radius: ${salon.radiusSm};
  font-family: ${salon.mono};
  font-size: 0.68rem;
  letter-spacing: 0.12em;
  color: ${salon.espressoSoft};
  white-space: nowrap;

  ${tablet} {
    justify-self: start;
    white-space: normal;
  }
`;

export function About() {
  const t = useTranslations("about");
  return (
    <Section id="about">
      <MacroBackdrop aria-hidden="true">
        <Image
          src="/necklaces/back-ozzy-macro.jpg"
          alt=""
          fill
          sizes="100vw"
        />
      </MacroBackdrop>
      <EspressoScrim aria-hidden="true" />

      <Container>
        <EditorialCol data-reveal>
          <Title>
            {t.rich("titleRich", {
              em: (chunks) => <em>{chunks}</em>,
            })}
          </Title>
          <Paragraph>{t("paragraph1")}</Paragraph>
          <Paragraph>{t("paragraph2")}</Paragraph>

          <QuoteBand>
            <p>&ldquo;{t("quote")}&rdquo;</p>
            <footer>{t("quoteAttribution")}</footer>
          </QuoteBand>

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
        </EditorialCol>

        <MacroSpecBadge data-reveal>
          <CornerTicks tone="dark" size={7} inset={4} />
          <span>{t("macroSpecTag")}</span>
        </MacroSpecBadge>
      </Container>
    </Section>
  );
}
