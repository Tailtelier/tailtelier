"use client";

import Image from "next/image";
import styled from "@emotion/styled";
import { keyframes } from "@emotion/react";
import { useTranslations } from "next-intl";

import { home } from "@/lib/home-theme";
import { PillLink, TextLink } from "@/components/ui/Home";
import { ArrowIcon } from "./ArrowIcon";

type Photo = { src: string; alt: string };

const tablet = "@media (max-width: 960px)";

const rise = keyframes`
  from { opacity: 0; transform: translateY(16px); }
  to { opacity: 1; transform: none; }
`;

const reveal = keyframes`
  from { clip-path: inset(8% 0 0 0 round 16px); opacity: 0.4; }
  to { clip-path: inset(0 0 0 0 round 16px); opacity: 1; }
`;

const Section = styled.section`
  background: ${home.bg};
  display: grid;
  grid-template-columns: minmax(0, 0.9fr) minmax(0, 1.1fr);
  gap: clamp(32px, 4vw, 64px);
  align-items: center;
  min-height: min(calc(100svh - 110px), 820px);
  padding: clamp(24px, 3vw, 40px) 0;
  padding-left: max(32px, calc((100vw - ${home.maxw}) / 2 + 32px));

  ${tablet} {
    grid-template-columns: 1fr;
    min-height: 0;
    padding: 0 0 48px;
  }
`;

const Copy = styled.div`
  max-width: 560px;
  animation: ${rise} 0.9s ${home.ease} both;

  ${tablet} {
    order: 2;
    padding: 0 20px;
  }

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;

const Title = styled.h1`
  font-family: ${home.display};
  font-weight: 400;
  font-size: clamp(2.6rem, 5vw, 4.6rem);
  line-height: 1.02;
  letter-spacing: -0.015em;
  color: ${home.ink};
  text-wrap: balance;
  margin-bottom: 24px;
`;

const Lead = styled.p`
  font-family: ${home.sans};
  font-size: clamp(1.05rem, 1.25vw, 1.18rem);
  line-height: 1.65;
  color: ${home.inkSoft};
  max-width: 30em;
  margin-bottom: 36px;
`;

const Actions = styled.div`
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 16px 28px;
  color: ${home.ink};
`;

// Two photographs side by side, running off the right edge of the page.
const Photos = styled.div`
  display: grid;
  grid-template-columns: minmax(0, 1.2fr) minmax(0, 1fr);
  gap: 14px;
  align-items: start;
  height: min(calc(100svh - 196px), 720px);

  ${tablet} {
    order: 1;
    height: auto;
    grid-template-columns: minmax(0, 1.4fr) minmax(0, 1fr);
    gap: 10px;
    padding: 12px 0 28px 0;
  }
`;

const Frame = styled.div<{ $offset?: boolean }>`
  position: relative;
  height: ${(p) => (p.$offset ? "82%" : "100%")};
  margin-top: ${(p) => (p.$offset ? "18%" : "0")};
  border-radius: ${(p) => (p.$offset ? `${home.radius} 0 0 ${home.radius}` : home.radius)};
  overflow: hidden;
  background: ${home.sand};
  animation: ${reveal} 1.2s ${home.ease} ${(p) => (p.$offset ? "0.15s" : "0s")} both;

  img {
    object-fit: cover;
  }

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }

  ${tablet} {
    height: auto;
    aspect-ratio: ${(p) => (p.$offset ? "3 / 4" : "4 / 5")};
    margin-top: ${(p) => (p.$offset ? "22%" : "0")};
    margin-left: ${(p) => (p.$offset ? "0" : "20px")};
  }
`;

export function HomeHero({ main, second }: { main: Photo; second: Photo }) {
  const t = useTranslations("home.hero");
  return (
    <Section>
      <Copy>
        <Title>{t("title")}</Title>
        <Lead>{t("lead")}</Lead>
        <Actions>
          <PillLink href="/shop">
            {t("cta")}
            <ArrowIcon />
          </PillLink>
          <TextLink href="/#how">{t("ctaSecondary")}</TextLink>
        </Actions>
      </Copy>
      <Photos>
        <Frame>
          <Image
            src={main.src}
            alt={main.alt}
            fill
            priority
            sizes="(max-width: 960px) 58vw, 32vw"
          />
        </Frame>
        <Frame $offset>
          <Image
            src={second.src}
            alt={second.alt}
            fill
            priority
            sizes="(max-width: 960px) 42vw, 26vw"
          />
        </Frame>
      </Photos>
    </Section>
  );
}
