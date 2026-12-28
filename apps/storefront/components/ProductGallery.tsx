"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import Image from "next/image";
import styled from "@emotion/styled";
import type { ProductImage } from "@/lib/products";

/**
 * The product-detail photo gallery — a framed main image with a horizontally
 * scrollable thumbnail carousel (prev/next arrows), used in place of the
 * decorative {@link Medallion} whenever a product has real photos
 * (`product.images`).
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
  bgSoft: "#16181c",
  line: "rgba(242, 240, 236, 0.14)",
  goldDeep: "#c9b896",
  radius: "10px",
  radiusLg: "14px",
  shadow: "0 24px 48px -24px rgba(0, 0, 0, 0.85)",
  sans: "var(--font-sans), system-ui, sans-serif",
};

const tablet = "@media (max-width: 900px)";
const mobile = "@media (max-width: 640px)";

const Frame = styled.div`
  position: sticky;
  top: 84px;
  display: flex;
  flex-direction: column;
  gap: 16px;
  min-width: 0;
  background: ${token.bgSoft};
  border: 1px solid ${token.line};
  border-radius: ${token.radiusLg};
  padding: 20px;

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
  background: #0b0c0e;
  border: 1px solid rgba(242, 240, 236, 0.08);
  box-shadow: ${token.shadow};

  img {
    object-fit: cover;
  }
`;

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

const Carousel = styled.div`
  position: relative;
  min-width: 0;
`;

const Track = styled.div`
  display: flex;
  gap: 12px;
  min-width: 0;
  overflow-x: auto;
  scroll-behavior: smooth;
  scroll-snap-type: x proximity;
  padding: 2px;

  @media (prefers-reduced-motion: reduce) {
    scroll-behavior: auto;
  }

  scrollbar-width: none;
  -ms-overflow-style: none;
  &::-webkit-scrollbar {
    display: none;
  }

  ${mobile} {
    gap: 8px;
  }
`;

const Thumb = styled("button", {
  shouldForwardProp: (prop) => prop !== "$active",
})<{ $active: boolean }>`
  position: relative;
  width: 72px;
  height: 72px;
  flex: 0 0 auto;
  scroll-snap-align: start;
  padding: 0;
  border-radius: 8px;
  overflow: hidden;
  cursor: pointer;
  background: #0b0c0e;
  border: 1.5px solid ${(p) => (p.$active ? token.goldDeep : token.line)};
  transition: border-color 0.2s ease;

  &:hover {
    border-color: ${token.goldDeep};
  }

  &:focus-visible {
    outline: 2px solid ${token.goldDeep};
    outline-offset: 2px;
  }

  img {
    object-fit: cover;
  }

  ${mobile} {
    width: 60px;
    height: 60px;
  }
`;

const Arrow = styled("button", {
  shouldForwardProp: (prop) => prop !== "$side",
})<{ $side: "left" | "right" }>`
  position: absolute;
  top: 50%;
  ${(p) => (p.$side === "left" ? "left: -8px;" : "right: -8px;")}
  transform: translateY(-50%);
  z-index: 1;
  width: 34px;
  height: 34px;
  border-radius: 50%;
  border: 1px solid rgba(242, 240, 236, 0.22);
  background: #191b1f;
  color: #f2f0ec;
  box-shadow: ${token.shadow};
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: opacity 0.2s ease, color 0.2s ease, border-color 0.2s ease;

  &:hover {
    color: ${token.goldDeep};
    border-color: ${token.goldDeep};
  }

  &:focus-visible {
    outline: 2px solid ${token.goldDeep};
    outline-offset: 2px;
  }

  &:disabled {
    opacity: 0;
    pointer-events: none;
  }

  svg {
    width: 16px;
    height: 16px;
  }
`;

const Tag = styled.span`
  font-family: var(--font-mono), ui-monospace, monospace;
  font-size: 0.7rem;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: ${token.goldDeep};
  font-weight: 500;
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

  // Thumbnail carousel: track which scroll arrows are usable as the strip
  // scrolls (or the viewport resizes), and scroll by roughly a page on click.
  const trackRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const updateArrows = useCallback(() => {
    const el = trackRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 1);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 1);
  }, []);

  useEffect(() => {
    updateArrows();
    window.addEventListener("resize", updateArrows);
    return () => window.removeEventListener("resize", updateArrows);
    // Re-measure when the visible-thumbnail count changes.
  }, [updateArrows, visible.length]);

  const scrollByPage = (direction: 1 | -1) => {
    const el = trackRef.current;
    if (!el) return;
    const reduce =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollBy?.({
      left: direction * el.clientWidth * 0.8,
      behavior: reduce ? "auto" : "smooth",
    });
  };

  const handleTabKeyDown = (e: React.KeyboardEvent, idx: number) => {
    if (
      e.key !== "ArrowRight" &&
      e.key !== "ArrowLeft" &&
      e.key !== "Home" &&
      e.key !== "End"
    ) {
      return;
    }
    e.preventDefault();
    const nextIdx =
      e.key === "Home"
        ? 0
        : e.key === "End"
          ? visible.length - 1
          : (idx + (e.key === "ArrowRight" ? 1 : -1) + visible.length) %
            visible.length;
    const nextImg = visible[nextIdx];
    if (!nextImg) return;
    setActiveSrc(nextImg.src);
    const tabs =
      trackRef.current?.querySelectorAll<HTMLButtonElement>('[role="tab"]');
    tabs?.[nextIdx]?.focus();
  };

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
        <Carousel>
          <Arrow
            $side="left"
            type="button"
            aria-label="Previous photos"
            disabled={!canScrollLeft}
            onClick={() => scrollByPage(-1)}
          >
            <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path
                d="M15 6l-6 6 6 6"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </Arrow>

          <Track
            ref={trackRef}
            role="tablist"
            aria-label="Product photos"
            onScroll={updateArrows}
          >
            {visible.map((img, idx) => (
              <Thumb
                key={img.src}
                type="button"
                role="tab"
                aria-selected={active?.src === img.src}
                aria-label={img.alt}
                $active={active?.src === img.src}
                onClick={() => setActiveSrc(img.src)}
                onKeyDown={(e) => handleTabKeyDown(e, idx)}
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
          </Track>

          <Arrow
            $side="right"
            type="button"
            aria-label="Next photos"
            disabled={!canScrollRight}
            onClick={() => scrollByPage(1)}
          >
            <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path
                d="M9 6l6 6-6 6"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </Arrow>
        </Carousel>
      ) : null}

      {tag ? <Tag>{tag}</Tag> : null}
    </Frame>
  );
}
