"use client";

import Image from "next/image";
import styled from "@emotion/styled";
import { useTranslations } from "next-intl";

import { paperGrain, proof } from "@/lib/proof-theme";
import {
  MountedImage,
  Pencil,
  PlateMark,
  ProofWrap,
  RuleLink,
  SheetLink,
} from "@/components/ui/Proof";
import { ArrowMark } from "./ProofMarks";

export type EditionPiece = {
  slug: string;
  name: string;
  tagline: string;
  priceFrom: number;
  image: { src: string; alt: string };
};

const tablet = "@media (max-width: 900px)";

const Field = styled.section`
  background-color: ${proof.paper};
  background-image: ${paperGrain};
  padding: clamp(72px, 9vw, 120px) 0 clamp(64px, 8vw, 104px);
  overflow: hidden;
`;

const Head = styled.div`
  display: grid;
  grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr);
  gap: 24px 64px;
  align-items: end;
  margin-bottom: clamp(44px, 6vw, 72px);

  ${tablet} {
    grid-template-columns: 1fr;
  }
`;

const Title = styled.h2`
  font-family: ${proof.display};
  font-optical-sizing: auto;
  font-weight: 500;
  font-size: clamp(2.1rem, 3.8vw, 3.4rem);
  line-height: 1.04;
  letter-spacing: -0.012em;
  color: ${proof.ink};
  text-wrap: balance;

  em {
    font-weight: 400;
  }
`;

const HeadSide = styled.div`
  display: grid;
  gap: 16px;
  justify-items: start;
  color: ${proof.ink};

  p {
    font-family: ${proof.text};
    font-size: 1.1rem;
    line-height: 1.6;
    color: ${proof.inkSoft};
    max-width: 32em;
  }
`;

/*
 * The drying line: proofs pulled today hang from one taut cord, each held by
 * a clip. Tops share the cord; the sheets hang to their own lengths.
 */
const Line = styled.ul`
  position: relative;
  list-style: none;
  display: grid;
  grid-template-columns: 1.32fr 1fr 1fr 1fr;
  gap: clamp(16px, 2.4vw, 36px);
  align-items: start;
  padding-top: 26px;

  &::before {
    content: "";
    position: absolute;
    left: -24px;
    right: -24px;
    top: 8px;
    height: 1px;
    background: ${proof.inkSoft};
    box-shadow: 0 1px 0 rgba(255, 255, 255, 0.6);
  }

  ${tablet} {
    display: flex;
    overflow-x: auto;
    scroll-snap-type: x mandatory;
    scroll-padding: 0 16px;
    margin: 0 -16px;
    padding: 26px 16px 18px;
    gap: 18px;

    &::before {
      display: none;
    }
  }
`;

const Hang = styled.li<{ $tilt: number; $drop: number }>`
  position: relative;
  transform: rotate(${(p) => p.$tilt}deg);
  transform-origin: 50% -20px;
  margin-top: ${(p) => p.$drop}px;
  transition: transform 0.6s cubic-bezier(0.16, 1, 0.3, 1);

  &:hover,
  &:focus-within {
    transform: rotate(0deg) translateY(-4px);
  }

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }

  ${tablet} {
    flex: 0 0 min(68vw, 300px);
    scroll-snap-align: start;
    margin-top: 0;

    &:first-of-type {
      flex-basis: min(78vw, 340px);
    }

    /* On the scrolling line each sheet carries its own stretch of cord. */
    &::before {
      content: "";
      position: absolute;
      top: -18px;
      left: -18px;
      right: 0;
      height: 1px;
      background: ${proof.inkSoft};
    }
  }
`;

/** A small bulldog clip holding the sheet to the line. */
const Clip = styled.span`
  position: absolute;
  top: -20px;
  left: 50%;
  width: 34px;
  height: 26px;
  transform: translateX(-50%);
  z-index: 2;
  background: linear-gradient(
    180deg,
    #e6c48f 0%,
    #b8894c 45%,
    #8a6230 100%
  );
  border-radius: 2px 2px 3px 3px;
  box-shadow: inset 0 1px 0 rgba(255, 245, 220, 0.6),
    inset 0 -6px 0 -4px rgba(60, 35, 10, 0.35),
    0 4px 6px -2px rgba(36, 25, 19, 0.45);

  /* The wire handle that loops over the line. */
  &::before {
    content: "";
    position: absolute;
    left: 8px;
    right: 8px;
    top: -10px;
    height: 13px;
    border: 1.5px solid #8a6230;
    border-bottom: 0;
    border-radius: 7px 7px 0 0;
  }
`;

const PieceSheet = styled(SheetLink)`
  padding: 12px 12px 18px;
`;

const PiecePlate = styled(PlateMark)`
  aspect-ratio: 4 / 5;
`;

const Caption = styled.div`
  display: grid;
  gap: 4px;
  padding: 14px 4px 0;

  strong {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 12px;
    font-family: ${proof.display};
    font-weight: 500;
    font-size: clamp(1.2rem, 1.6vw, 1.5rem);
    line-height: 1.1;
  }

  strong span {
    font-family: ${proof.text};
    font-weight: 400;
    font-size: 1rem;
    white-space: nowrap;
    font-variant-numeric: lining-nums tabular-nums;
  }
`;

const Tagline = styled(Pencil)`
  font-size: 1rem;
  line-height: 1.4;
`;

const More = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 8px;
  margin-top: 6px;
  font-family: ${proof.text};
  font-size: 0.95rem;
  color: ${proof.copperDeep};
`;

// Hand-hung: each sheet sits at its own small angle and drop on the line.
const HANG = [
  { tilt: -0.8, drop: 0 },
  { tilt: 0.9, drop: 10 },
  { tilt: -0.5, drop: 2 },
  { tilt: 1.1, drop: 14 },
];

export function Edition({ pieces }: { pieces: EditionPiece[] }) {
  const t = useTranslations("home.pieces");
  const tCard = useTranslations("productCard");
  return (
    <Field id="pieces">
      <ProofWrap>
        <Head>
          <Title>
            {t("titleLead")} <em>{t("titleEm")}</em>
          </Title>
          <HeadSide>
            <p>{t("lead")}</p>
            <RuleLink href="/shop">{t("all")}</RuleLink>
          </HeadSide>
        </Head>

        <Line>
          {pieces.map((p, i) => {
            const hang = HANG[i % HANG.length];
            return (
              <Hang key={p.slug} $tilt={hang.tilt} $drop={hang.drop}>
                <Clip aria-hidden="true" />
                <PieceSheet href={`/shop/${p.slug}`}>
                  <PiecePlate>
                    <MountedImage>
                      <Image
                        src={p.image.src}
                        alt={p.image.alt}
                        fill
                        sizes="(max-width: 900px) 78vw, 340px"
                      />
                    </MountedImage>
                  </PiecePlate>
                  <Caption>
                    <strong>
                      {p.name}
                      <span>{tCard("priceFrom", { price: p.priceFrom })}</span>
                    </strong>
                    <Tagline>{p.tagline}</Tagline>
                    <More>
                      {t("open")}
                      <ArrowMark size={15} />
                    </More>
                  </Caption>
                </PieceSheet>
              </Hang>
            );
          })}
        </Line>
      </ProofWrap>
    </Field>
  );
}
