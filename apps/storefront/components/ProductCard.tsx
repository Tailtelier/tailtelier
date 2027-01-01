"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import styled from "@emotion/styled";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { revealStyles } from "@/components/Reveal";
import {
  useOptionalAtelierShowcase,
  type AtelierMetal,
} from "@/components/context/AtelierShowcaseContext";
import { ArrowRightIcon } from "@/components/ui/Icons";
import type { Product } from "@/lib/products";
import { salon } from "./salonTokens";

const mobile = "@media (max-width: 640px)";

// Keep the outer card hit area stationary and lift the inner surface so hover
// motion never slides a card out from under a cursor near its edge.
const CardShell = styled.article`
  ${revealStyles}
  display: flex;
  flex-direction: column;
  height: 100%;

  &:hover [data-card-surface] {
    transform: translateY(-3px);
    border-color: ${salon.gold};
    box-shadow: ${salon.shadow};
  }

  &:hover [data-card-media] img {
    transform: scale(1.03);
  }

  &:hover [data-arrow] {
    color: ${salon.ink};
  }

  &:hover [data-arrow] svg {
    transform: translateX(3px);
  }

  @media (prefers-reduced-motion: reduce) {
    &:hover [data-card-surface],
    &:hover [data-card-media] img,
    &:hover [data-arrow] svg {
      transform: none;
    }
  }
`;

const CardSurface = styled("div", {
  shouldForwardProp: (prop) => prop !== "$highlighted",
})<{ $highlighted: boolean }>`
  display: flex;
  flex-direction: column;
  height: 100%;
  background: ${salon.card};
  border: 1px solid ${(p) => (p.$highlighted ? salon.gold : salon.line)};
  border-radius: ${salon.radius};
  padding: 14px;
  transition: transform 0.28s cubic-bezier(0.16, 1, 0.3, 1),
    border-color 0.22s ease, box-shadow 0.26s ease;

  @media (prefers-reduced-motion: reduce) {
    transition: border-color 0.2s ease, box-shadow 0.22s ease;
  }
`;

const MediaLink = styled(Link)`
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  aspect-ratio: 4 / 3;
  border-radius: ${salon.radiusSm};
  overflow: hidden;
  margin-bottom: 14px;
  background: radial-gradient(circle at 35% 30%, #fffaf2, #ece2d2);
  border: 1px solid ${salon.line};
  color: ${salon.accent};

  &:focus-visible {
    outline: 2px solid ${salon.accent};
    outline-offset: 2px;
  }

  svg {
    width: 48%;
    height: 48%;
  }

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

const CardHead = styled.div`
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 6px;
`;

const Title = styled.h3`
  font-family: ${salon.serif};
  font-weight: 400;
  font-size: 1.32rem;
  color: ${salon.ink};

  a {
    border-radius: 4px;
    transition: color 0.16s ease;
  }

  a:hover {
    color: ${salon.accent};
  }

  a:focus-visible {
    outline: 2px solid ${salon.accent};
    outline-offset: 2px;
  }
`;

const IndexNum = styled.span`
  font-family: ${salon.mono};
  font-size: 0.72rem;
  font-weight: 500;
  letter-spacing: 0.06em;
  color: ${salon.accent};
  font-variant-numeric: tabular-nums;
  flex-shrink: 0;
`;

const Tagline = styled.p`
  font-family: ${salon.sans};
  font-size: 0.88rem;
  line-height: 1.55;
  color: ${salon.inkSoft};
  margin-bottom: 14px;
  min-height: 42px;

  ${mobile} {
    min-height: auto;
  }
`;

const MetalRow = styled.div`
  display: flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 14px;
`;

const MetalPill = styled("button", {
  shouldForwardProp: (prop) => prop !== "$active",
})<{ $active: boolean }>`
  flex: 1 1 0;
  min-width: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 5px 8px;
  border-radius: 999px;
  border: 1px solid ${(p) => (p.$active ? salon.ink : salon.line)};
  background: ${(p) => (p.$active ? salon.bgElevated : salon.bg)};
  color: ${(p) => (p.$active ? salon.ink : salon.inkSoft)};
  font-family: ${salon.sans};
  font-size: 0.73rem;
  font-weight: ${(p) => (p.$active ? 600 : 400)};
  cursor: pointer;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  transition: border-color 0.18s ease, background 0.18s ease, color 0.18s ease;

  &:hover {
    border-color: ${(p) => (p.$active ? salon.ink : salon.gold)};
    color: ${salon.ink};
  }

  &:focus-visible {
    outline: 2px solid ${salon.accent};
    outline-offset: 2px;
  }
`;

const Swatch = styled("span", {
  shouldForwardProp: (prop) => prop !== "$metal",
})<{ $metal: AtelierMetal }>`
  width: 8px;
  height: 8px;
  border-radius: 50%;
  flex-shrink: 0;
  background: ${(p) =>
    p.$metal === "brass"
      ? `linear-gradient(135deg, ${salon.espressoGold} 0%, ${salon.brass} 100%)`
      : `linear-gradient(135deg, ${salon.bg} 0%, ${salon.steel} 100%)`};
  box-shadow: inset 0 0 0 1px rgba(43, 38, 32, 0.22);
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

const CustomizeLink = styled(Link)`
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-family: ${salon.sans};
  font-size: 0.82rem;
  font-weight: 600;
  color: ${salon.accent};
  border-radius: 4px;
  transition: color 0.15s ease;

  &:focus-visible {
    outline: 2px solid ${salon.accent};
    outline-offset: 2px;
  }

  svg {
    transition: transform 0.2s cubic-bezier(0.16, 1, 0.3, 1);
  }
`;

export function ProductCard({
  product,
  indexNum,
}: {
  product: Product;
  indexNum?: string;
}) {
  const t = useTranslations("productCard");
  const showcase = useOptionalAtelierShowcase();
  const [selectedMetal, setSelectedMetal] = useState<AtelierMetal>(
    showcase?.metal ?? "steel"
  );
  const [imgFailed, setImgFailed] = useState(false);

  // Sync card metal whenever the visitor switches metal in the hero stage above.
  useEffect(() => {
    if (showcase?.metal) {
      setSelectedMetal(showcase.metal);
      setImgFailed(false);
    }
  }, [showcase?.metal]);

  const imgIdx = product.metalImageIndex?.[selectedMetal] ?? 0;
  const cover = product.images?.[imgIdx] ?? product.images?.[0];
  const customizeLabel = t("customize").replace(/\s*→\s*$/, "");
  const metalQueryLabel =
    selectedMetal === "steel" ? "Stainless steel" : "Golden brass";
  const customizeHref = `/shop/${product.slug}?metal=${encodeURIComponent(metalQueryLabel)}#upload`;
  const isHighlighted = showcase?.activeSlug === product.slug;
  const imagePosition =
    cover?.src === "/bracelets/retriever-charm-wrist-gold.jpg"
      ? "center 88%"
      : undefined;

  return (
    <CardShell data-reveal>
      <CardSurface data-card-surface $highlighted={isHighlighted}>
        <MediaLink href={customizeHref} data-card-media>
          {cover && !imgFailed ? (
            <Image
              key={cover.src}
              src={cover.src}
              alt={cover.alt}
              fill
              style={imagePosition ? { objectPosition: imagePosition } : undefined}
              sizes="(max-width: 640px) 100vw, (max-width: 900px) 50vw, 25vw"
              onError={() => setImgFailed(true)}
            />
          ) : (
            product.icon
          )}
        </MediaLink>

        <CardHead>
          <Title>
            <Link href={customizeHref}>{product.name}</Link>
          </Title>
          {indexNum && <IndexNum aria-hidden="true">{indexNum}</IndexNum>}
        </CardHead>

        <Tagline>{product.tagline}</Tagline>

        <MetalRow
          role="group"
          aria-label={t("metalAria", { name: product.name })}
        >
          <MetalPill
            type="button"
            $active={selectedMetal === "steel"}
            aria-pressed={selectedMetal === "steel"}
            onClick={() => {
              setSelectedMetal("steel");
              setImgFailed(false);
            }}
          >
            <Swatch $metal="steel" aria-hidden="true" />
            <span>{t("steel")}</span>
          </MetalPill>
          <MetalPill
            type="button"
            $active={selectedMetal === "brass"}
            aria-pressed={selectedMetal === "brass"}
            onClick={() => {
              setSelectedMetal("brass");
              setImgFailed(false);
            }}
          >
            <Swatch $metal="brass" aria-hidden="true" />
            <span>{t("brass")}</span>
          </MetalPill>
        </MetalRow>

        <Meta>
          <Price>{t("priceFrom", { price: product.priceFrom })}</Price>
          <CustomizeLink href={customizeHref} data-arrow>
            <span>{customizeLabel}</span>
            <ArrowRightIcon size={13} />
          </CustomizeLink>
        </Meta>
      </CardSurface>
    </CardShell>
  );
}
