"use client";

import { useState } from "react";
import type { ReactNode } from "react";
import Image from "next/image";
import styled from "@emotion/styled";
import type { ProductImage } from "@/lib/products";

/**
 * The product-detail photo gallery — a framed main image with a row of
 * thumbnails, used in place of the decorative {@link Medallion} whenever a
 * product has real photos (`product.images`).
 *
 * Graceful degradation: any photo that fails to load is dropped from the set
 * (`onError`), and if every photo is missing the component falls back to the
 * keepsake `icon` rendered in the same round disc the Medallion uses. That
 * means the data can reference photos before the binaries are committed without
 * ever showing a broken image on the page.
 *
 * Design tokens are inlined so the component is self-contained and does not
 * depend on the `:root` custom properties declared in globals.css. The frame
 * mirrors components/Medallion.tsx so the two render interchangeably.
 */
const token = {
  bgSoft: "#fffdf9",
  line: "#e6ddcf",
  goldDeep: "#8a6d3f",
  radius: "20px",
  radiusLg: "28px",
  shadow: "0 18px 40px -24px rgba(43, 38, 32, 0.45)",
  sans: "var(--font-inter), system-ui, sans-serif",
};

const tablet = "@media (max-width: 900px)";
const mobile = "@media (max-width: 640px)";

const Frame = styled.div`
  position: sticky;
  top: 96px;
  display: flex;
  flex-direction: column;
  gap: 16px;
  background: ${token.bgSoft};
  border: 1px solid ${token.line};
  border-radius: ${token.radiusLg};
  padding: 24px;

  ${tablet} {
    position: static;
  }
`;

const Main = styled.div`
  position: relative;
  width: 100%;
  aspect-ratio: 1;
  border-radius: ${token.radius};
  overflow: hidden;
  background: radial-gradient(circle at 32% 28%, #fffaf2, #efe6d6 70%, #e3d6bf);
  box-shadow: ${token.shadow};

  img {
    object-fit: cover;
  }
`;

/** Round disc used for the icon fallback, matching the Medallion's disc. */
const Disc = styled.div`
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  color: ${token.goldDeep};

  svg {
    width: 55%;
    height: 55%;
  }
`;

const Thumbs = styled.div`
  display: flex;
  gap: 12px;
  flex-wrap: wrap;

  ${mobile} {
    gap: 8px;
  }
`;

const Thumb = styled.button<{ $active: boolean }>`
  position: relative;
  width: 72px;
  height: 72px;
  flex: 0 0 auto;
  padding: 0;
  border-radius: 12px;
  overflow: hidden;
  cursor: pointer;
  background: ${token.bgSoft};
  border: 2px solid ${(p) => (p.$active ? token.goldDeep : token.line)};
  transition: border-color 0.2s ease;

  &:hover {
    border-color: ${token.goldDeep};
  }

  img {
    object-fit: cover;
  }

  ${mobile} {
    width: 60px;
    height: 60px;
  }
`;

const Tag = styled.span`
  font-family: ${token.sans};
  font-size: 0.72rem;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  color: ${token.goldDeep};
  font-weight: 600;
  text-align: center;
`;

/**
 * @param images the product's photo set (caller guarantees at least one)
 * @param icon   keepsake artwork rendered if every photo fails to load
 * @param tag    optional caption shown beneath the gallery
 */
export function ProductGallery({
  images,
  icon,
  tag,
}: {
  images: ProductImage[];
  icon: ReactNode;
  tag?: ReactNode;
}) {
  const [activeSrc, setActiveSrc] = useState(images[0]?.src);
  const [failed, setFailed] = useState<string[]>([]);

  const visible = images.filter((img) => !failed.includes(img.src));
  const active =
    visible.find((img) => img.src === activeSrc) ?? visible[0] ?? null;

  const markFailed = (src: string) =>
    setFailed((prev) => (prev.includes(src) ? prev : [...prev, src]));

  return (
    <Frame>
      <Main>
        {active ? (
          <Image
            key={active.src}
            src={active.src}
            alt={active.alt}
            fill
            priority
            sizes="(max-width: 900px) 100vw, 50vw"
            onError={() => markFailed(active.src)}
          />
        ) : (
          <Disc aria-hidden="true">{icon}</Disc>
        )}
      </Main>

      {visible.length > 1 ? (
        <Thumbs role="tablist" aria-label="Product photos">
          {visible.map((img) => (
            <Thumb
              key={img.src}
              type="button"
              role="tab"
              aria-selected={active?.src === img.src}
              aria-label={img.alt}
              $active={active?.src === img.src}
              onClick={() => setActiveSrc(img.src)}
            >
              <Image
                src={img.src}
                alt=""
                fill
                sizes="72px"
                onError={() => markFailed(img.src)}
              />
            </Thumb>
          ))}
        </Thumbs>
      ) : null}

      {tag ? <Tag>{tag}</Tag> : null}
    </Frame>
  );
}
