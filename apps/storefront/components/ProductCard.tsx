"use client";

import { useState } from "react";
import Image from "next/image";
import styled from "@emotion/styled";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { revealStyles } from "@/components/Reveal";
import { ArrowRightIcon } from "@/components/ui/Icons";
import type { Product } from "@/lib/products";
import {
  getMetalQueryParam,
  getProductMetalMedia,
  type MetalKey,
} from "@/lib/product-metal-media";
import { salon } from "./salonTokens";

const mobile = "@media (max-width: 640px)";

const Card = styled("article", {
  shouldForwardProp: (prop) => prop !== "$compact" && prop !== "$noReveal",
})<{ $compact?: boolean; $noReveal?: boolean }>`
  ${(p) => (p.$noReveal ? "" : revealStyles)}
  display: flex;
  flex-direction: column;
  background: ${salon.card};
  border: 1px solid ${salon.line};
  border-radius: ${salon.radius};
  padding: ${(p) => (p.$compact ? "12px" : "14px")};
  transition: opacity 0.45s ${salon.ease}, border-color 0.24s ${salon.ease},
    box-shadow 0.28s ${salon.ease};

  &:hover {
    border-color: ${salon.gold};
    box-shadow: ${salon.shadow};
  }

  &:hover [data-arrow] {
    color: ${salon.ink};
  }

  &:hover [data-arrow] svg {
    transform: translateX(3px);
  }

  &:hover [data-card-media] img {
    transform: scale(1.025);
  }

  @media (prefers-reduced-motion: reduce) {
    transition: border-color 0.2s ease, box-shadow 0.22s ease;

    &:hover [data-card-media] img,
    &:hover [data-arrow] svg {
      transform: none;
    }
  }
`;

const MediaLink = styled(Link)`
  display: block;
  border-radius: ${salon.radiusSm};

  &:focus-visible {
    outline: 2px solid ${salon.accent};
    outline-offset: 2px;
  }
`;

const MediaFrame = styled("div", {
  shouldForwardProp: (prop) => prop !== "$compact",
})<{ $compact?: boolean }>`
  position: relative;
  aspect-ratio: 4 / 3;
  border-radius: ${salon.radiusSm};
  overflow: hidden;
  margin-bottom: ${(p) => (p.$compact ? "10px" : "12px")};
  background: radial-gradient(circle at 35% 30%, #fffaf2, #ece2d2);
  border: 1px solid ${salon.line};
  display: flex;
  align-items: center;
  justify-content: center;
  color: ${salon.accent};

  svg {
    width: 48%;
    height: 48%;
  }

  img {
    object-fit: cover;
    transition: transform 0.5s ${salon.ease};
  }

  @media (prefers-reduced-motion: reduce) {
    img {
      transition: none;
    }
  }
`;

const MetalBar = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 10px;
  padding-bottom: 8px;
  border-bottom: 1px solid ${salon.line};
`;

const MetalSwitchBtn = styled("button", {
  shouldForwardProp: (prop) => prop !== "$active",
})<{ $active: boolean }>`
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 2px 0 4px;
  border: 0;
  background: transparent;
  cursor: pointer;
  font-family: ${salon.sans};
  font-size: 0.72rem;
  font-weight: ${(p) => (p.$active ? 600 : 400)};
  color: ${(p) => (p.$active ? salon.ink : salon.inkSoft)};
  white-space: nowrap;
  transition: color 0.2s ${salon.ease};

  &::after {
    content: "";
    position: absolute;
    left: 0;
    right: 0;
    bottom: -1px;
    height: 1.5px;
    background: ${(p) => (p.$active ? salon.accent : salon.lineStrong)};
    transform: scaleX(${(p) => (p.$active ? 1 : 0)});
    transform-origin: left;
    transition: transform 0.28s ${salon.ease};
  }

  &:hover {
    color: ${salon.ink};

    &::after {
      transform: scaleX(1);
    }
  }

  &:focus-visible {
    outline: 2px solid ${salon.accent};
    outline-offset: 2px;
    border-radius: 3px;
  }

  @media (prefers-reduced-motion: reduce) {
    &::after {
      transition: none;
    }
  }
`;

const SwatchDot = styled("span", {
  shouldForwardProp: (prop) => prop !== "$metal",
})<{ $metal: MetalKey }>`
  width: 7px;
  height: 7px;
  border-radius: 50%;
  flex-shrink: 0;
  background: ${(p) =>
    p.$metal === "brass"
      ? `linear-gradient(135deg, #e5d2a3 0%, ${salon.brass} 100%)`
      : `linear-gradient(135deg, #dfe4ea 0%, ${salon.steel} 100%)`};
  box-shadow: inset 0 0 0 1px rgba(43, 38, 32, 0.22);
`;

const TitleLink = styled(Link)`
  display: inline-block;
  border-radius: 3px;

  &:hover h3 {
    color: ${salon.accent};
  }

  &:focus-visible {
    outline: 2px solid ${salon.accent};
    outline-offset: 2px;
  }
`;

const Title = styled("h3", {
  shouldForwardProp: (prop) => prop !== "$compact",
})<{ $compact?: boolean }>`
  font-family: ${salon.serif};
  font-weight: 400;
  font-size: ${(p) => (p.$compact ? "1.2rem" : "1.3rem")};
  color: ${salon.ink};
  margin-bottom: 5px;
  transition: color 0.2s ${salon.ease};
`;

const Tagline = styled("p", {
  shouldForwardProp: (prop) => prop !== "$compact",
})<{ $compact?: boolean }>`
  font-family: ${salon.sans};
  font-size: ${(p) => (p.$compact ? "0.83rem" : "0.88rem")};
  line-height: 1.5;
  color: ${salon.inkSoft};
  margin-bottom: ${(p) => (p.$compact ? "12px" : "16px")};
  min-height: ${(p) => (p.$compact ? "38px" : "42px")};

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
  padding-top: 11px;
  border-top: 1px solid ${salon.line};
`;

const Price = styled.span`
  font-family: ${salon.mono};
  font-weight: 500;
  font-size: 0.84rem;
  color: ${salon.ink};
  font-variant-numeric: tabular-nums;
`;

const CustomizeLink = styled(Link)`
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-family: ${salon.sans};
  font-size: 0.81rem;
  font-weight: 600;
  color: ${salon.accent};
  border-radius: 4px;
  padding: 2px 0;
  transition: color 0.2s ${salon.ease};

  svg {
    transition: transform 0.22s ${salon.ease};
  }

  &:hover {
    color: ${salon.ink};
  }

  &:focus-visible {
    outline: 2px solid ${salon.accent};
    outline-offset: 2px;
  }
`;

export function ProductCard({
  product,
  metal: controlledMetal,
  onMetalChange,
  compact = false,
  noReveal = false,
}: {
  product: Product;
  metal?: MetalKey;
  onMetalChange?: (metal: MetalKey) => void;
  compact?: boolean;
  noReveal?: boolean;
}) {
  const t = useTranslations("productCard");
  const tShop = useTranslations("homeShop");
  const [internalMetal, setInternalMetal] = useState<MetalKey>("steel");
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  const activeMetal = controlledMetal ?? internalMetal;
  const setMetal = (next: MetalKey) => {
    if (onMetalChange) {
      onMetalChange(next);
    } else {
      setInternalMetal(next);
    }
  };

  const fallbackCover = product.images?.[0];
  const media = getProductMetalMedia(product.slug, activeMetal, fallbackCover?.src);
  const imgFailed = !media || failedSrc === media.src;
  const customizeLabel = t("customize").replace(/\s*→\s*$/, "");
  const href = `/shop/${product.slug}?metal=${encodeURIComponent(
    getMetalQueryParam(activeMetal)
  )}`;

  const steelLabel = product.metals[0] ?? tShop("steel");
  const brassLabel = product.metals[1] ?? tShop("brass");

  return (
    <Card
      $compact={compact}
      $noReveal={noReveal}
      data-reveal={noReveal ? undefined : ""}
    >
      <MediaLink href={href} aria-label={product.name}>
        <MediaFrame $compact={compact} data-card-media>
          {media && !imgFailed ? (
            <Image
              src={media.src}
              alt={fallbackCover?.alt ?? product.name}
              fill
              sizes="(max-width: 640px) 100vw, (max-width: 900px) 50vw, 25vw"
              style={
                media.objectPosition
                  ? { objectPosition: media.objectPosition }
                  : undefined
              }
              onError={() => setFailedSrc(media.src)}
            />
          ) : (
            product.icon
          )}
        </MediaFrame>
      </MediaLink>

      <MetalBar role="group" aria-label={tShop("metalAria")}>
        <MetalSwitchBtn
          type="button"
          $active={activeMetal === "steel"}
          aria-pressed={activeMetal === "steel"}
          onClick={() => setMetal("steel")}
        >
          <SwatchDot $metal="steel" aria-hidden="true" />
          <span>{steelLabel}</span>
        </MetalSwitchBtn>
        <MetalSwitchBtn
          type="button"
          $active={activeMetal === "brass"}
          aria-pressed={activeMetal === "brass"}
          onClick={() => setMetal("brass")}
        >
          <SwatchDot $metal="brass" aria-hidden="true" />
          <span>{brassLabel}</span>
        </MetalSwitchBtn>
      </MetalBar>

      <TitleLink href={href}>
        <Title $compact={compact}>{product.name}</Title>
      </TitleLink>
      <Tagline $compact={compact}>{product.tagline}</Tagline>
      <Meta>
        <Price>{t("priceFrom", { price: product.priceFrom })}</Price>
        <CustomizeLink href={href} data-arrow>
          <span>{customizeLabel}</span>
          <ArrowRightIcon size={13} />
        </CustomizeLink>
      </Meta>
    </Card>
  );
}
