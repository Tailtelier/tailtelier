"use client";

import Image from "next/image";
import styled from "@emotion/styled";
import { useTranslations } from "next-intl";

import { Link } from "@/i18n/navigation";
import { home } from "@/lib/home-theme";
import { photoRevealStyles } from "@/components/Reveal";
import { HomeLead, HomeTitle, HomeWrap, TextLink } from "@/components/ui/Home";
import { ArrowIcon } from "./ArrowIcon";

export type HomePiece = {
  slug: string;
  name: string;
  priceFrom: number;
  image: { src: string; alt: string };
};

const tablet = "@media (max-width: 960px)";
const phone = "@media (max-width: 560px)";

const FACTS = ["studio", "preview", "shipping"] as const;

const Facts = styled.ul`
  list-style: none;
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  background: ${home.bg};
  border-top: 1px solid ${home.line};
  border-bottom: 1px solid ${home.line};

  li {
    padding: 20px 24px;
    text-align: center;
    font-family: ${home.sans};
    font-size: 0.95rem;
    font-weight: 500;
    color: ${home.ink};
  }

  li + li {
    border-left: 1px solid ${home.line};
  }

  ${tablet} {
    grid-template-columns: 1fr;

    li {
      padding: 14px 20px;
    }

    li + li {
      border-left: 0;
      border-top: 1px solid ${home.line};
    }
  }
`;

const Section = styled.section`
  background: ${home.night};
  padding: clamp(72px, 9vw, 120px) 0;
  scroll-margin-top: 72px;
`;

const Head = styled.div`
  display: flex;
  align-items: end;
  justify-content: space-between;
  gap: 24px 48px;
  flex-wrap: wrap;
  margin-bottom: clamp(32px, 4vw, 52px);
  color: ${home.onNight};

  > div {
    display: grid;
    gap: 14px;
  }
`;

const Grid = styled.ul`
  list-style: none;
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 16px;

  ${tablet} {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  ${phone} {
    gap: 10px;
  }
`;

const Tile = styled(Link)`
  ${photoRevealStyles}
  position: relative;
  display: block;
  aspect-ratio: 4 / 5;
  border-radius: ${home.radius};
  overflow: hidden;
  background: ${home.nightLift};
  color: #fff;

  img {
    object-fit: cover;
    transition: transform 0.9s ${home.ease};
  }

  /* A soft scrim so the label always reads over the photograph. */
  &::after {
    content: "";
    position: absolute;
    inset: 45% 0 0 0;
    background: linear-gradient(to top, rgba(20, 14, 10, 0.72), rgba(20, 14, 10, 0));
    pointer-events: none;
  }

  &:hover img {
    transform: scale(1.04);
  }

  &:focus-visible {
    outline: 2px solid ${home.onNight};
    outline-offset: 3px;
  }

  @media (prefers-reduced-motion: reduce) {
    img {
      transition: none;
    }
  }
`;

const Label = styled.span`
  position: absolute;
  left: 20px;
  right: 20px;
  bottom: 18px;
  z-index: 1;
  display: flex;
  align-items: end;
  justify-content: space-between;
  gap: 12px;

  strong {
    font-family: ${home.display};
    font-weight: 400;
    font-size: clamp(1.25rem, 1.8vw, 1.6rem);
    line-height: 1.1;
  }

  span {
    font-family: ${home.sans};
    font-size: 0.92rem;
    font-weight: 500;
    white-space: nowrap;
    opacity: 0.92;
  }

  ${phone} {
    left: 14px;
    right: 14px;
    bottom: 12px;
    flex-direction: column;
    align-items: start;
    gap: 2px;
  }
`;

const AllLink = styled(TextLink)`
  color: ${home.onNight};
`;

export function HomePieces({ pieces }: { pieces: HomePiece[] }) {
  const t = useTranslations("home.pieces");
  const tFacts = useTranslations("home.facts");
  const tCard = useTranslations("productCard");
  return (
    <>
      <Facts>
        {FACTS.map((key) => (
          <li key={key}>{tFacts(key)}</li>
        ))}
      </Facts>
      <Section id="pieces">
        <HomeWrap>
          <Head>
            <div>
              <HomeTitle $onNight>{t("title")}</HomeTitle>
              <HomeLead $onNight>{t("lead")}</HomeLead>
            </div>
            <AllLink href="/shop">
              {t("all")}
              <ArrowIcon />
            </AllLink>
          </Head>
          <Grid>
            {pieces.map((p) => (
              <li key={p.slug}>
                <Tile href={`/shop/${p.slug}`} data-reveal>
                  <Image
                    src={p.image.src}
                    alt={p.image.alt}
                    fill
                    sizes="(max-width: 960px) 50vw, 300px"
                  />
                  <Label>
                    <strong>{p.name}</strong>
                    <span>{tCard("priceFrom", { price: p.priceFrom })}</span>
                  </Label>
                </Tile>
              </li>
            ))}
          </Grid>
        </HomeWrap>
      </Section>
    </>
  );
}
