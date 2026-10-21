"use client";

import Image from "next/image";
import styled from "@emotion/styled";
import { keyframes } from "@emotion/react";
import { useTranslations } from "next-intl";

import { Link } from "@/i18n/navigation";
import { copperPlate, proof } from "@/lib/proof-theme";
import {
  InkButton,
  Pencil,
  PlateMark,
  PrintedImage,
  ProofWrap,
  RuleLink,
  Sheet,
} from "@/components/ui/Proof";
import { ArrowMark } from "./ProofMarks";

export type HeroPiece = { slug: string; name: string; priceFrom: number };

const tablet = "@media (max-width: 900px)";
const phone = "@media (max-width: 640px)";

// The print is pulled through the press: ink appears across the plate from the
// press bed side, decelerating as the roller lets go.
const pull = keyframes`
  from { clip-path: inset(0 100% 0 0); }
  to { clip-path: inset(0 0 0 0); }
`;

const settle = keyframes`
  from { opacity: 0; transform: translateY(14px); }
  to { opacity: 1; transform: none; }
`;

const Field = styled.section`
  background: ${copperPlate};
  padding: clamp(16px, 2.2vw, 28px) 0 clamp(28px, 4vw, 44px);
`;

const HeroSheet = styled(Sheet)`
  padding: clamp(14px, 2.4vw, 32px);
  animation: ${settle} 0.9s cubic-bezier(0.16, 1, 0.3, 1) both;

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;

const Plate = styled(PlateMark)`
  height: clamp(200px, 30vh, 380px);

  ${tablet} {
    height: auto;
    aspect-ratio: 4 / 3;
  }

  ${phone} {
    aspect-ratio: 1 / 1;
  }
`;

const Pulled = styled(PrintedImage)`
  animation: ${pull} 1.5s cubic-bezier(0.16, 1, 0.3, 1) 0.25s both;

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;

const Margin = styled.div`
  display: grid;
  grid-template-columns: minmax(0, 1.55fr) minmax(0, 1fr);
  gap: clamp(20px, 4vw, 64px);
  align-items: end;
  padding: clamp(20px, 2.2vw, 28px) clamp(4px, 1vw, 12px) 0;

  ${tablet} {
    grid-template-columns: 1fr;
    gap: 18px;
  }
`;

const Title = styled.h1`
  font-family: ${proof.display};
  font-optical-sizing: auto;
  font-weight: 500;
  font-size: clamp(2.3rem, 4vw, 3.6rem);
  line-height: 1.02;
  letter-spacing: -0.015em;
  color: ${proof.ink};
  text-wrap: balance;

  em {
    font-style: italic;
    font-weight: 400;
  }
`;

const Side = styled.div`
  display: grid;
  gap: 18px;
  justify-items: start;
`;

const Lead = styled.p`
  font-family: ${proof.text};
  font-size: clamp(1.05rem, 1.2vw, 1.16rem);
  line-height: 1.6;
  color: ${proof.inkSoft};
  max-width: 34em;
`;

const Actions = styled.div`
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 14px 26px;
`;

const SignLine = styled.div`
  display: flex;
  justify-content: space-between;
  gap: 16px;
  margin: clamp(18px, 2vw, 24px) clamp(4px, 1vw, 12px) 0;
  padding-top: 10px;
  border-top: 1px solid ${proof.rule};
  font-size: 0.98rem;

  ${phone} {
    font-size: 0.9rem;

    span:last-of-type {
      text-align: right;
    }
  }
`;

const Index = styled.nav`
  display: grid;
  grid-template-columns: auto repeat(4, minmax(0, 1fr));
  align-items: stretch;
  margin-top: clamp(14px, 1.8vw, 22px);
  color: ${proof.ink};
  border-top: 1px solid rgba(36, 25, 19, 0.35);
  border-bottom: 1px solid rgba(36, 25, 19, 0.35);

  ${tablet} {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
`;

const IndexLabel = styled.p`
  font-family: ${proof.text};
  font-style: italic;
  font-size: 1rem;
  padding: 18px 28px 18px 0;
  align-self: center;

  ${tablet} {
    grid-column: 1 / -1;
    padding: 12px 0 4px;
  }
`;

const PieceLink = styled(Link)`
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 2px;
  padding: 14px 20px;
  border-left: 1px solid rgba(36, 25, 19, 0.28);
  color: ${proof.ink};
  transition: background 0.25s ease;

  strong {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    font-family: ${proof.display};
    font-weight: 500;
    font-size: clamp(1.15rem, 1.5vw, 1.4rem);
    line-height: 1.15;
  }

  span {
    font-family: ${proof.text};
    font-size: 0.98rem;
    font-variant-numeric: lining-nums tabular-nums;
  }

  svg {
    flex-shrink: 0;
    transition: transform 0.35s cubic-bezier(0.16, 1, 0.3, 1);
  }

  &:hover {
    background: rgba(255, 240, 225, 0.22);
  }

  &:hover svg {
    transform: translateX(4px);
  }

  &:focus-visible {
    outline: 2px solid ${proof.ink};
    outline-offset: -4px;
  }

  ${tablet} {
    border-left: 0;
    border-top: 1px solid rgba(36, 25, 19, 0.28);
    padding: 14px 4px;

    &:nth-of-type(odd) {
      padding-right: 16px;
      border-right: 1px solid rgba(36, 25, 19, 0.28);
    }

    &:nth-of-type(even) {
      padding-left: 16px;
    }
  }
`;

export function ProofHero({ pieces }: { pieces: HeroPiece[] }) {
  const t = useTranslations("home.hero");
  const tCard = useTranslations("productCard");
  return (
    <Field>
      <ProofWrap>
        <HeroSheet>
          <Plate>
            <Pulled $position="62% 27%">
              <Image
                src="/home/engraving-proof.jpg"
                alt={t("plateAlt")}
                fill
                priority
                sizes="(max-width: 1248px) 100vw, 1200px"
              />
            </Pulled>
          </Plate>
          <Margin>
            <Title>
              {t("titleLead")} <em>{t("titleEm")}</em>
            </Title>
            <Side>
              <Lead>{t("lead")}</Lead>
              <Actions>
                <InkButton href="/shop">
                  {t("cta")}
                  <ArrowMark />
                </InkButton>
                <RuleLink href="/#proof">{t("ctaSecondary")}</RuleLink>
              </Actions>
            </Side>
          </Margin>
          <SignLine>
            <Pencil>{t("proofNote")}</Pencil>
            <Pencil>{t("studioNote")}</Pencil>
          </SignLine>
        </HeroSheet>

        <Index aria-label={t("indexLabel")}>
          <IndexLabel>{t("indexLabel")}</IndexLabel>
          {pieces.map((p) => (
            <PieceLink key={p.slug} href={`/shop/${p.slug}`}>
              <strong>
                {p.name}
                <ArrowMark size={16} />
              </strong>
              <span>{tCard("priceFrom", { price: p.priceFrom })}</span>
            </PieceLink>
          ))}
        </Index>
      </ProofWrap>
    </Field>
  );
}
