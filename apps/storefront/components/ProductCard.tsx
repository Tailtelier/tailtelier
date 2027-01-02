"use client";

import { useState } from "react";
import Image from "next/image";
import styled from "@emotion/styled";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { revealStyles } from "@/components/Reveal";
import {
  ATELIER_KEEPSAKE_IMAGES,
  METAL_QUERY_LABELS,
  useAtelierShowcase,
  type MetalKey,
} from "@/components/context/AtelierShowcaseContext";
import { ArrowRightIcon } from "@/components/ui/Icons";
import type { Product } from "@/lib/products";
import { salon } from "./salonTokens";

const mobile = "@media (max-width: 640px)";

const Card = styled.article`
  ${revealStyles}
  display: flex;
  flex-direction: column;
  background: ${salon.card};
  border: 1px solid ${salon.line};
  border-radius: ${salon.radius};
  padding: 14px;
  transition: opacity 0.35s ease, transform 0.22s cubic-bezier(0.16, 1, 0.3, 1),
    border-color 0.2s ease, box-shadow 0.22s ease;

  &:hover {
    transform: translateY(-3px);
    border-color: ${salon.gold};
    box-shadow: ${salon.shadow};
  }

  &:hover [data-arrow] {
    color: ${salon.ink};
  }

  &:hover [data-arrow] svg {
    transform: translateX(3px);
  }

  &:hover [data-media] {
    transform: scale(1.035);
  }

  @media (prefers-reduced-motion: reduce) {
    transition: border-color 0.2s ease, box-shadow 0.22s ease;

    &:hover,
    &:hover [data-media],
    &:hover [data-arrow] svg {
      transform: none;
    }
  }
`;

const CardLink = styled(Link)`
  display: flex;
  flex-direction: column;
  flex: 1 1 auto;
  text-decoration: none;
  color: inherit;
  border-radius: ${salon.radiusSm};

  &:focus-visible {
    outline: 2px solid ${salon.accent};
    outline-offset: 4px;
  }
`;

const MediaFrame = styled.div`
  position: relative;
  aspect-ratio: 4 / 3;
  border-radius: ${salon.radiusSm};
  overflow: hidden;
  margin-bottom: 16px;
  background: radial-gradient(
    circle at 50% 44%,
    ${salon.bgElevated} 0%,
    ${salon.bg} 74%,
    #eee6d8 100%
  );
  border: 1px solid ${salon.line};
  display: flex;
  align-items: center;
  justify-content: center;
  color: ${salon.accent};
  padding: 14px;

  svg {
    width: 48%;
    height: 48%;
  }
`;

const StudioStack = styled.div`
  position: relative;
  width: 100%;
  height: 100%;
  transition: transform 0.42s cubic-bezier(0.16, 1, 0.3, 1);

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`;

const StudioImg = styled("img", {
  shouldForwardProp: (prop) => prop !== "$visible",
})<{ $visible: boolean }>`
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: contain;
  display: block;
  opacity: ${(p) => (p.$visible ? 1 : 0)};
  pointer-events: none;
  filter: drop-shadow(0 12px 16px rgba(43, 38, 32, 0.14));
  transition: opacity 220ms ease;

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`;

const PhotoImgWrap = styled.div`
  position: absolute;
  inset: 0;

  img {
    object-fit: cover;
    transition: transform 0.42s cubic-bezier(0.16, 1, 0.3, 1);
  }

  @media (prefers-reduced-motion: reduce) {
    img {
      transition: none;
    }
  }
`;

const Title = styled.h3`
  font-family: ${salon.serif};
  font-weight: 400;
  font-size: 1.32rem;
  color: ${salon.ink};
  margin-bottom: 6px;
`;

const Tagline = styled.p`
  font-family: ${salon.sans};
  font-size: 0.88rem;
  line-height: 1.55;
  color: ${salon.inkSoft};
  margin-bottom: 16px;
  min-height: 42px;

  ${mobile} {
    min-height: auto;
  }
`;

const Meta = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-top: auto;
  padding-top: 12px;
  border-top: 1px solid ${salon.line};
`;

const MetaLeft = styled.div`
  display: inline-flex;
  align-items: center;
  gap: 10px;
`;

const Price = styled.span`
  font-family: ${salon.mono};
  font-weight: 500;
  font-size: 0.84rem;
  color: ${salon.ink};
  font-variant-numeric: tabular-nums;
`;

const SwatchRow = styled.div`
  display: inline-flex;
  align-items: center;
  gap: 4px;
`;

const SwatchBtn = styled("button", {
  shouldForwardProp: (prop) => prop !== "$active" && prop !== "$metal",
})<{ $active: boolean; $metal: MetalKey }>`
  width: 20px;
  height: 20px;
  padding: 0;
  border-radius: 50%;
  border: 1px solid ${(p) => (p.$active ? salon.accent : "transparent")};
  background: transparent;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: border-color 160ms ease;

  &:hover {
    border-color: ${(p) => (p.$active ? salon.accent : salon.lineStrong)};
  }

  &:focus-visible {
    outline: 2px solid ${salon.accent};
    outline-offset: 2px;
  }

  &::before {
    content: "";
    width: 11px;
    height: 11px;
    border-radius: 50%;
    background: ${(p) =>
      p.$metal === "brass"
        ? `linear-gradient(135deg, ${salon.espressoGold} 0%, ${salon.gold} 55%, ${salon.accent} 100%)`
        : `linear-gradient(135deg, ${salon.bgElevated} 0%, ${salon.steel} 62%, ${salon.inkSoft} 100%)`};
    box-shadow: inset 0 0 0 1px rgba(43, 38, 32, 0.2);
  }
`;

const CustomizeLink = styled(Link)`
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-family: ${salon.sans};
  font-size: 0.82rem;
  font-weight: 600;
  color: ${salon.accent};
  text-decoration: none;
  transition: color 0.15s ease;

  &:hover {
    color: ${salon.ink};
  }

  &:focus-visible {
    outline: 2px solid ${salon.accent};
    outline-offset: 3px;
    border-radius: 4px;
  }

  svg {
    transition: transform 0.18s ease;
  }
`;

export function ProductCard({ product }: { product: Product }) {
  const t = useTranslations("productCard");
  const tDock = useTranslations("hero.dock");
  const { metal, setMetal } = useAtelierShowcase();
  const [imgFailed, setImgFailed] = useState(false);

  const atelierAsset = ATELIER_KEEPSAKE_IMAGES[product.slug];
  const cover = product.images?.[0];
  const customizeLabel = t("customize").replace(/\s*→\s*$/, "");
  const metalLabel = METAL_QUERY_LABELS[metal];
  const detailHref = `/shop/${product.slug}?metal=${encodeURIComponent(metalLabel)}`;

  return (
    <Card data-reveal>
      <CardLink href={detailHref}>
        <MediaFrame>
          {atelierAsset && !imgFailed ? (
            <StudioStack data-media>
              <StudioImg
                src={atelierAsset.steel}
                alt={metal === "steel" ? `${product.name} — ${tDock("steel")}` : ""}
                aria-hidden={metal !== "steel" ? true : undefined}
                $visible={metal === "steel"}
                loading="eager"
                decoding="async"
                onError={() => setImgFailed(true)}
              />
              <StudioImg
                src={atelierAsset.brass}
                alt={metal === "brass" ? `${product.name} — ${tDock("brass")}` : ""}
                aria-hidden={metal !== "brass" ? true : undefined}
                $visible={metal === "brass"}
                loading="eager"
                decoding="async"
                onError={() => setImgFailed(true)}
              />
            </StudioStack>
          ) : cover && !imgFailed ? (
            <PhotoImgWrap data-media>
              <Image
                src={cover.src}
                alt={cover.alt}
                fill
                sizes="(max-width: 640px) 100vw, (max-width: 900px) 50vw, 25vw"
                onError={() => setImgFailed(true)}
              />
            </PhotoImgWrap>
          ) : (
            product.icon
          )}
        </MediaFrame>
        <Title>{product.name}</Title>
        <Tagline>{product.tagline}</Tagline>
      </CardLink>
      <Meta>
        <MetaLeft>
          <Price>{t("priceFrom", { price: product.priceFrom })}</Price>
          <SwatchRow role="group" aria-label={tDock("metalAria")}>
            <SwatchBtn
              type="button"
              $metal="steel"
              $active={metal === "steel"}
              aria-label={tDock("steel")}
              aria-pressed={metal === "steel"}
              onClick={() => setMetal("steel")}
            />
            <SwatchBtn
              type="button"
              $metal="brass"
              $active={metal === "brass"}
              aria-label={tDock("brass")}
              aria-pressed={metal === "brass"}
              onClick={() => setMetal("brass")}
            />
          </SwatchRow>
        </MetaLeft>
        <CustomizeLink href={`${detailHref}#upload`} data-arrow>
          <span>{customizeLabel}</span>
          <ArrowRightIcon size={13} />
        </CustomizeLink>
      </Meta>
    </Card>
  );
}
