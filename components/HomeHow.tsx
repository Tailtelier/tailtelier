"use client";

import Image from "next/image";
import styled from "@emotion/styled";
import { useTranslations } from "next-intl";

import { home } from "@/lib/home-theme";
import { photoRevealStyles } from "@/components/Reveal";
import { HomeLead, HomeTitle, HomeWrap, PillLink } from "@/components/ui/Home";
import { ArrowIcon } from "./ArrowIcon";

const tablet = "@media (max-width: 960px)";

const STEPS = ["send", "preview", "approve"] as const;

const Section = styled.section`
  background: ${home.bg};
  padding: clamp(80px, 10vw, 136px) 0;
  scroll-margin-top: 72px;
`;

const Grid = styled.div`
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: clamp(40px, 6vw, 96px);
  align-items: center;

  ${tablet} {
    grid-template-columns: 1fr;
  }
`;

const Photo = styled.div`
  ${photoRevealStyles}
  position: relative;
  aspect-ratio: 4 / 5;
  border-radius: ${home.radius};
  overflow: hidden;
  background: ${home.sand};

  img {
    object-fit: cover;
  }

  ${tablet} {
    max-width: 560px;
  }
`;

const Copy = styled.div`
  display: grid;
  gap: 20px;
  justify-items: start;
`;

// The three steps are a real sequence, so they keep their numbers.
const Steps = styled.ol`
  list-style: none;
  counter-reset: step;
  display: grid;
  width: 100%;
  margin: 16px 0 12px;
  border-top: 1px solid ${home.line};
`;

const Step = styled.li`
  counter-increment: step;
  display: grid;
  grid-template-columns: 48px minmax(0, 1fr);
  gap: 8px;
  padding: 22px 0;
  border-bottom: 1px solid ${home.line};

  &::before {
    content: counter(step);
    font-family: ${home.display};
    font-size: 1.5rem;
    line-height: 1.2;
    color: ${home.clay};
  }

  h3 {
    font-family: ${home.sans};
    font-weight: 600;
    font-size: 1.06rem;
    color: ${home.ink};
    margin-bottom: 4px;
  }

  p {
    font-family: ${home.sans};
    font-size: 1rem;
    line-height: 1.6;
    color: ${home.inkSoft};
    max-width: 34em;
  }
`;

export function HomeHow({ alt }: { alt: string }) {
  const t = useTranslations("home.how");
  return (
    <Section id="how">
      <HomeWrap>
        <Grid>
          <Photo data-reveal>
            <Image
              src="/bracelets/corgi-charm-wrist-silver.jpg"
              alt={alt}
              fill
              sizes="(max-width: 960px) 90vw, 600px"
            />
          </Photo>
          <Copy>
            <HomeTitle>{t("title")}</HomeTitle>
            <HomeLead>{t("lead")}</HomeLead>
            <Steps>
              {STEPS.map((key) => (
                <Step key={key}>
                  <div>
                    <h3>{t(`steps.${key}.title`)}</h3>
                    <p>{t(`steps.${key}.text`)}</p>
                  </div>
                </Step>
              ))}
            </Steps>
            <PillLink href="/shop">
              {t("cta")}
              <ArrowIcon />
            </PillLink>
          </Copy>
        </Grid>
      </HomeWrap>
    </Section>
  );
}
