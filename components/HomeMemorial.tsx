"use client";

import Image from "next/image";
import styled from "@emotion/styled";
import { useTranslations } from "next-intl";

import { home } from "@/lib/home-theme";
import { HomeWrap } from "@/components/ui/Home";

const tablet = "@media (max-width: 960px)";

const Section = styled.section`
  background: ${home.night};
  color: ${home.onNight};
  padding: clamp(80px, 11vw, 150px) 0;
`;

const Grid = styled.div`
  display: grid;
  grid-template-columns: minmax(0, 0.7fr) minmax(0, 1.3fr);
  gap: clamp(40px, 7vw, 112px);
  align-items: center;

  ${tablet} {
    grid-template-columns: 1fr;
  }
`;

const Photo = styled.div`
  position: relative;
  aspect-ratio: 4 / 5;
  border-radius: ${home.radius};
  overflow: hidden;
  background: ${home.nightLift};

  img {
    object-fit: cover;
  }

  ${tablet} {
    max-width: 240px;
  }
`;

// The studio's own line is the heading of this passage.
const Quote = styled.h2`
  font-family: ${home.display};
  font-weight: 400;
  font-size: clamp(2.1rem, 4vw, 3.6rem);
  line-height: 1.08;
  letter-spacing: -0.01em;
  text-wrap: balance;
  margin-bottom: 28px;
`;

const Body = styled.p`
  font-family: ${home.sans};
  font-size: 1.1rem;
  line-height: 1.7;
  color: ${home.onNightSoft};
  max-width: 34em;
`;

export function HomeMemorial({ alt }: { alt: string }) {
  const t = useTranslations("home.memorial");
  return (
    <Section>
      <HomeWrap>
        <Grid>
          <Photo>
            <Image
              src="/keychains/circle-queenbee-memorial.jpg"
              alt={alt}
              fill
              sizes="(max-width: 960px) 360px, 400px"
            />
          </Photo>
          <div>
            <Quote>{t("quote")}</Quote>
            <Body>{t("body")}</Body>
          </div>
        </Grid>
      </HomeWrap>
    </Section>
  );
}
