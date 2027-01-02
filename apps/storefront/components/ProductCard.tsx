"use client";

import { useState } from "react";
import Image from "next/image";
import styled from "@emotion/styled";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { revealStyles } from "@/components/Reveal";
import { ArrowRightIcon } from "@/components/ui/Icons";
import { useMetalPreference } from "@/components/context/MetalPreferenceContext";
import { SHOWCASE_RENDER_BY_SLUG } from "@/components/showcase/showcaseData";
import type { Product } from "@/lib/products";
import { salon } from "./salonTokens";

const mobile = "@media (max-width: 640px)";

const Card = styled(Link)`
  ${revealStyles}
  display: flex;
  flex-direction: column;
  background: ${salon.card};
  border: 1px solid ${salon.line};
  border-radius: ${salon.radius};
  padding: 14px;
  transition: opacity 0.35s ease, transform 0.2s ease, border-color 0.2s ease,
    box-shadow 0.22s ease;

  &:hover {
    transform: translateY(-4px);
    border-color: ${salon.gold};
    box-shadow: ${salon.shadow};
  }

  &:active {
    transform: translateY(-1px);
  }

  &:focus-visible {
    outline: 2px solid ${salon.accent};
    outline-offset: 2px;
  }

  &:hover [data-arrow] {
    color: ${salon.ink};
  }

  &:hover [data-arrow] svg {
    transform: translateX(3px);
  }

  &:hover img {
    transform: scale(1.03);
  }

  @media (prefers-reduced-motion: reduce) {
    transition: border-color 0.2s ease, box-shadow 0.22s ease;

    &:hover,
    &:active,
    &:hover img,
    &:hover [data-arrow] svg {
      transform: none;
    }
  }
`;

const MediaFrame = styled("div", {
  shouldForwardProp: (prop) => prop !== "$studioCutout",
})<{ $studioCutout?: boolean }>`
  position: relative;
  aspect-ratio: 4 / 3;
  border-radius: ${salon.radiusSm};
  overflow: hidden;
  margin-bottom: 16px;
  background: ${(p) =>
    p.$studioCutout
      ? `radial-gradient(circle at 46% 36%, ${salon.bgElevated} 0%, ${salon.bg} 74%, #efe8dc 100%)`
      : "radial-gradient(circle at 35% 30%, #fffaf2, #ece2d2)"};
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
    object-fit: ${(p) => (p.$studioCutout ? "contain" : "cover")};
    padding: ${(p) => (p.$studioCutout ? "14px" : "0")};
    filter: ${(p) =>
      p.$studioCutout
        ? "drop-shadow(0 12px 18px rgba(43, 38, 32, 0.16))"
        : "none"};
    transition: transform 0.4s cubic-bezier(0.16, 1, 0.3, 1);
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
  margin-bottom: 18px;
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

const Price = styled.span`
  font-family: ${salon.mono};
  font-weight: 500;
  font-size: 0.86rem;
  color: ${salon.ink};
  font-variant-numeric: tabular-nums;
`;

const LinkArrow = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-family: ${salon.sans};
  font-size: 0.82rem;
  font-weight: 600;
  color: ${salon.accent};
  transition: color 0.15s ease;

  svg {
    transition: transform 0.18s ease;
  }
`;

export function ProductCard({
  product,
  showMetalPreview = false,
}: {
  product: Product;
  showMetalPreview?: boolean;
}) {
  const t = useTranslations("productCard");
  const { metal, metalQuery } = useMetalPreference();
  const [imgFailed, setImgFailed] = useState(false);

  const matchedRender = showMetalPreview
    ? SHOWCASE_RENDER_BY_SLUG[product.slug]?.[metal]
    : undefined;
  const cover = product.images?.[0];
  const imgSrc = matchedRender ?? cover?.src;
  const isStudioCutout = Boolean(matchedRender);
  const customizeLabel = t("customize").replace(/\s*→\s*$/, "");
  const cardHref = `/shop/${product.slug}?metal=${encodeURIComponent(metalQuery)}`;

  return (
    <Card href={cardHref} data-reveal>
      <MediaFrame $studioCutout={isStudioCutout}>
        {imgSrc && !imgFailed ? (
          <Image
            src={imgSrc}
            alt={cover?.alt ?? product.name}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 900px) 50vw, 25vw"
            onError={() => setImgFailed(true)}
          />
        ) : (
          product.icon
        )}
      </MediaFrame>
      <Title>{product.name}</Title>
      <Tagline>{product.tagline}</Tagline>
      <Meta>
        <Price>{t("priceFrom", { price: product.priceFrom })}</Price>
        <LinkArrow data-arrow>
          <span>{customizeLabel}</span>
          <ArrowRightIcon size={13} />
        </LinkArrow>
      </Meta>
    </Card>
  );
}
