"use client";

import { useRef } from "react";
import Image from "next/image";
import styled from "@emotion/styled";
import { useTranslations } from "next-intl";

import { home } from "@/lib/home-theme";
import { photoRevealStyles } from "@/components/Reveal";
import { HomeWrap } from "@/components/ui/Home";
import { useScrollProgress } from "@/components/hooks/useScrollProgress";

const tablet = "@media (max-width: 960px)";

/*
 * The quote lights up word by word as it scrolls through the screen. `--p`
 * (0 as the section enters, 1 as it leaves) becomes `--q`, the share of the
 * quote lit; each word fades in when `--q` passes its place in the line.
 * Without JavaScript or with reduced motion the whole quote is lit.
 */
const Section = styled.section`
  --q: clamp(0, (var(--p, 1) - 0.18) / 0.36, 1);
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
  ${photoRevealStyles}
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

const Word = styled.span`
  opacity: clamp(0.2, calc(var(--q) * var(--n) - var(--i) + 0.4), 1);
  transition: opacity 0.2s linear;
`;

// Words for spaced scripts; characters for scripts written without spaces
// (Traditional Chinese). Deterministic, so server and client render alike.
function splitWords(text: string): string[] {
  return /\s/.test(text) ? text.split(/(?<=\s)/) : Array.from(text);
}

export function HomeMemorial({ alt }: { alt: string }) {
  const t = useTranslations("home.memorial");
  const ref = useRef<HTMLElement>(null);
  useScrollProgress(ref, "pass");
  const words = splitWords(t("quote"));
  return (
    <Section ref={ref}>
      <HomeWrap>
        <Grid>
          <Photo data-reveal>
            <Image
              src="/keychains/circle-queenbee-memorial.jpg"
              alt={alt}
              fill
              sizes="(max-width: 960px) 360px, 400px"
            />
          </Photo>
          <div>
            <Quote>
              {words.map((w, i) => (
                <Word
                  key={i}
                  style={{ "--i": i, "--n": words.length } as React.CSSProperties}
                >
                  {w}
                </Word>
              ))}
            </Quote>
            <Body>{t("body")}</Body>
          </div>
        </Grid>
      </HomeWrap>
    </Section>
  );
}
