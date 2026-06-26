"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import styled from "@emotion/styled";
import { revealStyles } from "@/components/Reveal";
import type { Product } from "@/lib/products";

/**
 * The product card grid, shared by every place that lists keepsakes: the
 * home-page collection (`components/Shop.tsx`), the shop index
 * (`app/shop/page.tsx`), and the "More keepsakes" band on the product detail
 * page (`app/shop/[slug]/page.tsx`). These replace the old `.product-grid` /
 * `.product-card` / `.product-img` / `.product-meta` / `.price` / `.link-arrow`
 * global classes so the markup lives in one component instead of being
 * duplicated across three consumers.
 *
 * Design tokens are inlined so the component is self-contained and does not
 * depend on the `:root` custom properties declared in globals.css. The font
 * stacks reference the next/font CSS variables set on <html> by app/layout.tsx.
 */
const token = {
  bg: "#ffffff",
  ink: "#2b2620",
  inkSoft: "#6b6256",
  line: "#e6ddcf",
  goldDeep: "#8a6d3f",
  radius: "18px",
  shadow: "0 18px 40px -24px rgba(43, 38, 32, 0.45)",
  serif: "var(--font-fraunces), Georgia, serif",
};

const tablet = "@media (max-width: 900px)";
const mobile = "@media (max-width: 640px)";

/** Four-up grid that collapses to two columns on tablet and one on mobile. */
export const ProductGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 24px;

  ${tablet} {
    grid-template-columns: repeat(2, 1fr);
  }

  ${mobile} {
    grid-template-columns: 1fr;
  }
`;

const Card = styled(Link)`
  ${revealStyles}
  background: ${token.bg};
  border: 1px solid ${token.line};
  border-radius: ${token.radius};
  padding: 22px;
  /* Fold the reveal's opacity fade into the card's own transition so the
     hover lift stays snappy (0.2s) while the entrance still fades over 0.5s.
     This overrides the transition from revealStyles above. */
  transition: opacity 0.5s ease, transform 0.2s ease, box-shadow 0.2s ease;

  &:hover {
    transform: translateY(-6px);
    box-shadow: ${token.shadow};
  }

  h3 {
    font-size: 1.22rem;
    margin-bottom: 6px;
  }

  p {
    font-size: 0.9rem;
    color: ${token.inkSoft};
    margin-bottom: 16px;
    min-height: 40px;

    ${mobile} {
      min-height: auto;
    }
  }
`;

const Img = styled.div`
  position: relative;
  aspect-ratio: 1;
  border-radius: 14px;
  overflow: hidden;
  margin-bottom: 18px;
  background: radial-gradient(circle at 35% 30%, #fffaf2, #ece2d2);
  display: flex;
  align-items: center;
  justify-content: center;
  color: ${token.goldDeep};

  svg {
    width: 56%;
    height: 56%;
  }

  img {
    object-fit: cover;
  }
`;

const Meta = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
`;

const Price = styled.span`
  font-family: ${token.serif};
  font-weight: 600;
  font-size: 1.05rem;
`;

const LinkArrow = styled.span`
  font-size: 0.88rem;
  font-weight: 600;
  color: ${token.goldDeep};

  &:hover {
    color: ${token.ink};
  }
`;

/** A single keepsake card linking to its product detail page. */
export function ProductCard({ product }: { product: Product }) {
  // Prefer the first product photo as the thumbnail, falling back to the
  // decorative icon if there are none or the image fails to load.
  const [imgFailed, setImgFailed] = useState(false);
  const cover = product.images?.[0];

  return (
    <Card href={`/shop/${product.slug}`} data-reveal>
      <Img>
        {cover && !imgFailed ? (
          <Image
            src={cover.src}
            alt={cover.alt}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 900px) 50vw, 25vw"
            onError={() => setImgFailed(true)}
          />
        ) : (
          product.icon
        )}
      </Img>
      <h3>{product.name}</h3>
      <p>{product.tagline}</p>
      <Meta>
        <Price>from ${product.priceFrom}</Price>
        <LinkArrow>Customize →</LinkArrow>
      </Meta>
    </Card>
  );
}
