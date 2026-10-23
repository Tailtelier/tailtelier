"use client";

import Image from "next/image";
import styled from "@emotion/styled";
import { useTranslations } from "next-intl";

import { home } from "@/lib/home-theme";
import { photoRevealStyles } from "@/components/Reveal";
import { HomeLead, HomeTitle, HomeWrap, PillLink, TextLink } from "@/components/ui/Home";
import { ArrowIcon } from "./ArrowIcon";

const tablet = "@media (max-width: 960px)";

const Section = styled.section`
  background: ${home.bg};
  padding: clamp(72px, 9vw, 120px) 0;
`;

const Panel = styled.div`
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  align-items: stretch;
  border-radius: ${home.radius};
  overflow: hidden;
  background: ${home.sand};

  ${tablet} {
    grid-template-columns: 1fr;
  }
`;

const Copy = styled.div`
  display: grid;
  align-content: center;
  justify-items: start;
  gap: 20px;
  padding: clamp(36px, 6vw, 88px);
  color: ${home.ink};
`;

const Actions = styled.div`
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 16px 28px;
  margin-top: 8px;
`;

const Photo = styled.div`
  ${photoRevealStyles}
  position: relative;
  min-height: 420px;

  img {
    object-fit: cover;
  }

  ${tablet} {
    min-height: 0;
    aspect-ratio: 4 / 3;
  }
`;

export function HomeClose({ alt }: { alt: string }) {
  const t = useTranslations("home.close");
  return (
    <Section>
      <HomeWrap>
        <Panel>
          <Copy>
            <HomeTitle>{t("title")}</HomeTitle>
            <HomeLead>{t("lead")}</HomeLead>
            <Actions>
              <PillLink href="/shop">
                {t("cta")}
                <ArrowIcon />
              </PillLink>
              <TextLink href="/orders">{t("order")}</TextLink>
            </Actions>
          </Copy>
          <Photo data-reveal>
            <Image
              src="/keychains/circle-biscuit-brass-linen.jpg"
              alt={alt}
              fill
              sizes="(max-width: 960px) 100vw, 620px"
            />
          </Photo>
        </Panel>
      </HomeWrap>
    </Section>
  );
}
