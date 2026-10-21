"use client";

import Image from "next/image";
import styled from "@emotion/styled";
import { useTranslations } from "next-intl";

import { home } from "@/lib/home-theme";
import { photoRevealStyles } from "@/components/Reveal";
import { HomeLead, HomeTitle, HomeWrap } from "@/components/ui/Home";

const tablet = "@media (max-width: 960px)";

const TERMS = ["engraving", "shipping", "time", "promise"] as const;

const Section = styled.section`
  background: ${home.sand};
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

const Copy = styled.div`
  display: grid;
  gap: 20px;
`;

// The close-up and the finished pair, overlapped like two prints on a table.
const Photos = styled.div`
  position: relative;
  aspect-ratio: 1 / 1;

  ${tablet} {
    order: -1;
    max-width: 560px;
  }
`;

const Shot = styled.div<{ $front?: boolean }>`
  ${photoRevealStyles}
  position: absolute;
  overflow: hidden;
  border-radius: ${home.radius};
  background: ${home.sandDeep};
  ${(p) =>
    p.$front
      ? `right: 0; bottom: 0; width: 52%; aspect-ratio: 4 / 5;
         box-shadow: 0 24px 48px -24px rgba(43, 33, 25, 0.45);
         outline: 8px solid ${home.sand};`
      : `left: 0; top: 0; width: 70%; aspect-ratio: 4 / 5;`}

  img {
    object-fit: cover;
  }
`;

const Terms = styled.dl`
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0 32px;
  margin-top: 12px;

  div {
    padding: 18px 0;
    border-top: 1px solid rgba(43, 33, 25, 0.14);
  }

  dt {
    font-family: ${home.sans};
    font-size: 0.9rem;
    color: ${home.inkSoft};
    margin-bottom: 4px;
  }

  dd {
    font-family: ${home.display};
    font-size: 1.35rem;
    line-height: 1.2;
    color: ${home.ink};
  }

  @media (max-width: 480px) {
    grid-template-columns: 1fr;
  }
`;

export function HomeStudio({
  macroAlt,
  pairAlt,
}: {
  macroAlt: string;
  pairAlt: string;
}) {
  const t = useTranslations("home.studio");
  return (
    <Section id="studio">
      <HomeWrap>
        <Grid>
          <Copy>
            <HomeTitle>{t("title")}</HomeTitle>
            <HomeLead>{t("body1")}</HomeLead>
            <HomeLead>{t("body2")}</HomeLead>
            <Terms>
              {TERMS.map((key) => (
                <div key={key}>
                  <dt>{t(`terms.${key}.label`)}</dt>
                  <dd>{t(`terms.${key}.value`)}</dd>
                </div>
              ))}
            </Terms>
          </Copy>
          <Photos>
            <Shot data-reveal>
              <Image
                src="/home/engraving-proof.jpg"
                alt={macroAlt}
                fill
                sizes="(max-width: 960px) 64vw, 420px"
              />
            </Shot>
            <Shot $front data-reveal>
              <Image
                src="/necklaces/heart-outline-dog-materials.jpg"
                alt={pairAlt}
                fill
                sizes="(max-width: 960px) 48vw, 320px"
              />
            </Shot>
          </Photos>
        </Grid>
      </HomeWrap>
    </Section>
  );
}
