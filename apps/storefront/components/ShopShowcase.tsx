"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import styled from "@emotion/styled";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { ButtonLink } from "@/components/ui/Button";
import { CornerTicks } from "@/components/ui/CornerTicks";
import { ArrowRightIcon } from "@/components/ui/Icons";
import { ProductCarousel } from "@/components/ui/ProductCarousel";
import { ProductCard } from "@/components/ProductCard";
import type { Product } from "@/lib/products";
import {
  getMetalQueryParam,
  getProductMetalMedia,
  type MetalKey,
} from "@/lib/product-metal-media";
import { salon } from "./salonTokens";

const collapseMq = "@media (max-width: 899px)";
const mobileMq = "@media (max-width: 640px)";

// Staggered editorial pin coordinates (vertical %) per keepsake column,
// kept cleanly in the upper half so the floating bottom-left card never occludes pin 01.
const PIN_TOP_POSITIONS = [22, 34, 20, 32] as const;

// Scroll stops for the 4 keepsake specimens across [0, 0.72] before smooth settle/fan-out [0.72, 0.90].
const FORM_STOPS = [0.06, 0.25, 0.44, 0.62] as const;
const SETTLE_START = 0.70;
const SETTLE_END = 0.88;

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

const ShowcaseRunway = styled.section`
  position: relative;
  background: ${salon.bg};
  height: calc(clamp(640px, calc(100svh - 56px), 840px) + 1850px);

  ${collapseMq} {
    height: auto;
    padding: 68px 0;
  }

  ${mobileMq} {
    padding: 56px 0;
  }

  @media (prefers-reduced-motion: reduce) {
    height: auto;
    padding: 84px 0;
  }
`;

const StickyFrame = styled.div`
  position: sticky;
  top: 56px;
  height: clamp(640px, calc(100svh - 56px), 840px);
  width: 100%;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  background: ${salon.bg};

  ${collapseMq} {
    position: relative;
    top: 0;
    height: auto;
    overflow: visible;
  }

  @media (prefers-reduced-motion: reduce) {
    position: relative;
    top: 0;
    height: auto;
    overflow: visible;
  }
`;

const Inner = styled.div`
  width: 100%;
  max-width: ${salon.maxw};
  margin: 0 auto;
  padding: 24px 28px 44px;
  height: 100%;
  display: flex;
  flex-direction: column;
  gap: 16px;

  ${collapseMq} {
    height: auto;
    padding: 0 28px;
    gap: 28px;
  }

  ${mobileMq} {
    padding: 0 18px;
    gap: 24px;
  }

  @media (prefers-reduced-motion: reduce) {
    height: auto;
    padding: 0 28px;
    gap: 32px;
  }
`;

const HeaderBar = styled.div`
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 24px;
  flex-shrink: 0;

  ${collapseMq} {
    flex-direction: column;
    align-items: flex-start;
    gap: 12px;
  }
`;

const HeadCopy = styled.div`
  max-width: 640px;

  h2 {
    font-family: ${salon.serif};
    font-weight: 400;
    font-size: clamp(1.9rem, 3vw, 2.55rem);
    line-height: 1.08;
    color: ${salon.ink};

    em {
      font-style: italic;
      color: ${salon.accent};

      &:lang(zh-TW) {
        font-style: normal;
      }
    }
  }

  p {
    color: ${salon.inkSoft};
    margin-top: 8px;
    font-size: 0.94rem;
    line-height: 1.55;
  }
`;

const HeaderMeta = styled.div`
  display: inline-flex;
  align-items: center;
  gap: 14px;
  flex-shrink: 0;

  ${collapseMq} {
    display: none;
  }

  @media (prefers-reduced-motion: reduce) {
    display: none;
  }
`;

const IndexCounter = styled.span`
  font-family: ${salon.mono};
  font-size: 0.72rem;
  letter-spacing: 0.1em;
  color: ${salon.inkMuted};
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
`;

const ModeToggleBtn = styled.button`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 13px;
  border-radius: 999px;
  border: 1px solid ${salon.lineStrong};
  background: ${salon.bgElevated};
  color: ${salon.ink};
  font-family: ${salon.sans};
  font-size: 0.76rem;
  font-weight: 500;
  cursor: pointer;
  white-space: nowrap;
  transition: border-color 0.22s ${salon.ease}, color 0.22s ${salon.ease},
    background 0.22s ${salon.ease};

  &:hover {
    border-color: ${salon.gold};
    color: ${salon.accent};
    background: ${salon.card};
  }

  &:focus-visible {
    outline: 2px solid ${salon.accent};
    outline-offset: 2px;
  }
`;

const DesktopMorphArea = styled.div`
  position: relative;
  flex: 1 1 auto;
  min-height: 0;

  ${collapseMq} {
    display: none;
  }

  @media (prefers-reduced-motion: reduce) {
    display: none;
  }
`;

const StageLayer = styled("div", {
  shouldForwardProp: (prop) => prop !== "$interactive",
})<{ $interactive: boolean }>`
  position: absolute;
  inset: 0;
  display: grid;
  grid-template-columns: minmax(0, 1fr) 204px;
  gap: 16px;
  align-items: stretch;
  pointer-events: ${(p) => (p.$interactive ? "auto" : "none")};
  will-change: opacity, transform;
`;

const StageFrame = styled.div`
  position: relative;
  width: 100%;
  height: 100%;
  border-radius: ${salon.radiusLg};
  border: 1px solid ${salon.lineStrong};
  background: ${salon.bgElevated};
  overflow: hidden;
  box-shadow: ${salon.shadowSm};
`;

const StageColumns = styled.div`
  position: absolute;
  inset: 0;
  display: flex;
  gap: 1px;
  background: ${salon.lineStrong};
`;

const SpecimenColumn = styled("div", {
  shouldForwardProp: (prop) => prop !== "$active",
})<{ $active: boolean }>`
  position: relative;
  flex: ${(p) => (p.$active ? 2.45 : 0.85)};
  min-width: 0;
  height: 100%;
  overflow: hidden;
  background: #ede4d6;
  cursor: pointer;
  transition: flex 0.65s ${salon.ease};

  img {
    object-fit: cover;
    filter: ${(p) =>
      p.$active ? "saturate(1) brightness(1)" : "saturate(0.72) brightness(0.92)"};
    transform: scale(${(p) => (p.$active ? 1.015 : 1.04)});
    transition: filter 0.55s ${salon.ease}, transform 0.7s ${salon.ease};
  }
`;

const ColumnVeil = styled("div", {
  shouldForwardProp: (prop) => prop !== "$active",
})<{ $active: boolean }>`
  position: absolute;
  inset: 0;
  pointer-events: none;
  background: ${(p) =>
    p.$active
      ? "linear-gradient(180deg, rgba(43, 38, 32, 0.04) 0%, rgba(43, 38, 32, 0) 45%, rgba(43, 38, 32, 0.24) 100%)"
      : "linear-gradient(180deg, rgba(247, 243, 236, 0.34) 0%, rgba(247, 243, 236, 0.2) 55%, rgba(43, 38, 32, 0.22) 100%)"};
  transition: background 0.55s ${salon.ease};
`;

const CircularPin = styled("button", {
  shouldForwardProp: (prop) => prop !== "$active" && prop !== "$top",
})<{ $active: boolean; $top: number }>`
  position: absolute;
  top: ${(p) => p.$top}%;
  left: 50%;
  transform: translate(-50%, -50%);
  z-index: 5;
  width: ${(p) => (p.$active ? "40px" : "34px")};
  height: ${(p) => (p.$active ? "40px" : "34px")};
  border-radius: 50%;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-family: ${salon.mono};
  font-size: 0.73rem;
  font-weight: 500;
  letter-spacing: 0.04em;
  font-variant-numeric: tabular-nums;
  cursor: pointer;
  border: 1px solid ${(p) => (p.$active ? salon.gold : salon.lineStrong)};
  background: ${(p) =>
    p.$active ? salon.accent : "rgba(255, 253, 249, 0.9)"};
  color: ${(p) => (p.$active ? salon.bgElevated : salon.ink)};
  backdrop-filter: blur(8px);
  box-shadow: ${(p) =>
    p.$active
      ? "0 0 0 5px rgba(176, 141, 87, 0.26), 0 8px 20px -10px rgba(43, 38, 32, 0.45)"
      : "0 6px 16px -10px rgba(43, 38, 32, 0.35)"};
  transition: width 0.35s ${salon.ease}, height 0.35s ${salon.ease},
    background 0.28s ${salon.ease}, color 0.28s ${salon.ease},
    border-color 0.28s ${salon.ease}, box-shadow 0.35s ${salon.ease};

  &:hover {
    border-color: ${salon.gold};
    background: ${(p) => (p.$active ? salon.accentHover : salon.bgElevated)};
  }

  &:focus-visible {
    outline: 2px solid ${salon.accent};
    outline-offset: 4px;
  }
`;

const SelectorRail = styled.div`
  position: relative;
  height: 100%;
  padding: 28px 32px 28px 18px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  align-items: flex-end;
  background: rgba(255, 253, 249, 0.92);
  backdrop-filter: blur(16px);
  border: 1px solid ${salon.lineStrong};
  border-radius: ${salon.radiusLg};
  box-shadow: ${salon.shadowSm};

  &::before {
    content: "";
    position: absolute;
    right: 17px;
    top: 38px;
    bottom: 38px;
    width: 1px;
    background: ${salon.lineStrong};
  }
`;

const RailProgress = styled("span", {
  shouldForwardProp: (prop) => prop !== "$ratio",
})<{ $ratio: number }>`
  position: absolute;
  right: 17px;
  top: 38px;
  bottom: 38px;
  width: 1px;
  background: ${salon.accent};
  transform-origin: top center;
  transform: scaleY(${(p) => p.$ratio});
  transition: transform 0.35s ${salon.ease};
  pointer-events: none;
`;

const RailBtn = styled("button", {
  shouldForwardProp: (prop) => prop !== "$active",
})<{ $active: boolean }>`
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 2px;
  background: none;
  border: 0;
  padding: 2px 0;
  cursor: pointer;
  text-align: right;
  color: ${(p) => (p.$active ? salon.ink : salon.inkSoft)};
  transition: color 0.24s ${salon.ease};

  &:hover {
    color: ${salon.ink};
  }

  &:focus-visible {
    outline: 2px solid ${salon.accent};
    outline-offset: 4px;
    border-radius: 4px;
  }

  &::after {
    content: "";
    position: absolute;
    right: ${(p) => (p.$active ? "-20px" : "-18px")};
    top: 50%;
    transform: translateY(-50%);
    width: ${(p) => (p.$active ? "10px" : "6px")};
    height: ${(p) => (p.$active ? "10px" : "6px")};
    border-radius: 50%;
    border: ${(p) => (p.$active ? `1.5px solid ${salon.accent}` : "none")};
    background: ${(p) =>
      p.$active
        ? `radial-gradient(circle, ${salon.accent} 0 2px, ${salon.bgElevated} 2.4px 100%)`
        : salon.lineStrong};
    transition: background 0.24s ${salon.ease}, border-color 0.24s ${salon.ease};
  }
`;

const RailNum = styled("span", {
  shouldForwardProp: (prop) => prop !== "$active",
})<{ $active: boolean }>`
  font-family: ${salon.mono};
  font-size: 0.7rem;
  letter-spacing: 0.08em;
  font-variant-numeric: tabular-nums;
  color: ${(p) => (p.$active ? salon.accent : "inherit")};
`;

const RailName = styled("span", {
  shouldForwardProp: (prop) => prop !== "$active",
})<{ $active: boolean }>`
  font-family: ${salon.sans};
  font-size: 0.78rem;
  font-weight: ${(p) => (p.$active ? 600 : 400)};
  white-space: nowrap;
`;

const FloatingProductCard = styled.div`
  position: absolute;
  left: 20px;
  bottom: 20px;
  z-index: 6;
  width: min(416px, calc(100% - 40px));
  padding: 16px;
  background: rgba(255, 253, 249, 0.92);
  backdrop-filter: blur(18px);
  border: 1px solid ${salon.lineStrong};
  border-radius: ${salon.radius};
  box-shadow: ${salon.shadow};
`;

const FloatTop = styled.div`
  display: grid;
  grid-template-columns: 78px minmax(0, 1fr);
  gap: 14px;
  align-items: center;
  margin-bottom: 12px;
`;

const FloatThumb = styled.div`
  position: relative;
  width: 78px;
  height: 78px;
  border-radius: ${salon.radiusSm};
  overflow: hidden;
  border: 1px solid ${salon.line};
  background: #ede4d6;
  flex-shrink: 0;

  img {
    object-fit: cover;
  }
`;

const FloatInfo = styled.div`
  min-width: 0;
`;

const FloatSpec = styled.span`
  display: inline-block;
  font-family: ${salon.mono};
  font-size: 0.68rem;
  letter-spacing: 0.1em;
  color: ${salon.accent};
  font-variant-numeric: tabular-nums;
  margin-bottom: 3px;
`;

const FloatTitle = styled.h3`
  font-family: ${salon.serif};
  font-weight: 400;
  font-size: 1.32rem;
  line-height: 1.12;
  color: ${salon.ink};
  margin-bottom: 4px;
`;

const FloatTagline = styled.p`
  font-family: ${salon.sans};
  font-size: 0.82rem;
  line-height: 1.45;
  color: ${salon.inkSoft};
  margin: 0;
`;

const FloatMetals = styled.div`
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 8px 0 10px;
  border-top: 1px solid ${salon.line};
  border-bottom: 1px solid ${salon.line};
  margin-bottom: 12px;
`;

const FloatMetalBtn = styled("button", {
  shouldForwardProp: (prop) => prop !== "$active",
})<{ $active: boolean }>`
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 2px 0 4px;
  border: 0;
  background: transparent;
  cursor: pointer;
  font-family: ${salon.sans};
  font-size: 0.76rem;
  font-weight: ${(p) => (p.$active ? 600 : 400)};
  color: ${(p) => (p.$active ? salon.ink : salon.inkSoft)};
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
`;

const FloatDot = styled("span", {
  shouldForwardProp: (prop) => prop !== "$metal",
})<{ $metal: MetalKey }>`
  width: 8px;
  height: 8px;
  border-radius: 50%;
  flex-shrink: 0;
  background: ${(p) =>
    p.$metal === "brass"
      ? `linear-gradient(135deg, #e5d2a3 0%, ${salon.brass} 100%)`
      : `linear-gradient(135deg, #dfe4ea 0%, ${salon.steel} 100%)`};
  box-shadow: inset 0 0 0 1px rgba(43, 38, 32, 0.22);
`;

const FloatFoot = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
`;

const FloatPrice = styled.span`
  font-family: ${salon.mono};
  font-size: 0.88rem;
  font-weight: 500;
  color: ${salon.ink};
  font-variant-numeric: tabular-nums;
`;

const FloatCta = styled(Link)`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 8px 16px;
  border-radius: 999px;
  background: ${salon.btnBg};
  color: ${salon.btnInk};
  font-family: ${salon.sans};
  font-size: 0.8rem;
  font-weight: 600;
  text-decoration: none;
  white-space: nowrap;
  transition: background 0.22s ${salon.ease}, box-shadow 0.22s ${salon.ease};

  &:hover {
    background: ${salon.btnHover};
    box-shadow: ${salon.shadowSm};
  }

  &:focus-visible {
    outline: 2px solid ${salon.accent};
    outline-offset: 2px;
  }
`;

const SettledLayer = styled("div", {
  shouldForwardProp: (prop) => prop !== "$interactive",
})<{ $interactive: boolean }>`
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  justify-content: center;
  pointer-events: ${(p) => (p.$interactive ? "auto" : "none")};
  will-change: opacity;
`;

const SettledGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 18px;
  align-items: stretch;
`;

const FanSlot = styled.div`
  display: flex;
  will-change: transform;

  & > article {
    width: 100%;
  }
`;

const SettledFooter = styled.div`
  display: flex;
  justify-content: flex-start;
  margin-top: 18px;
`;

const StaticGridWrap = styled.div`
  display: none;

  ${collapseMq} {
    display: block;
  }

  @media (prefers-reduced-motion: reduce) {
    display: block;
  }
`;

const StaticFooter = styled.div`
  margin-top: 30px;
  display: flex;
  justify-content: flex-start;
`;

export function ShopShowcase({ products }: { products: Product[] }) {
  const t = useTranslations("homeShop");
  const tCard = useTranslations("productCard");

  const runwayRef = useRef<HTMLElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);

  const [activeIndex, setActiveIndex] = useState(0);
  const [settleT, setSettleT] = useState(0);
  const [metals, setMetals] = useState<Record<string, MetalKey>>(() => {
    const initial: Record<string, MetalKey> = {};
    for (const p of products) initial[p.slug] = "steel";
    return initial;
  });

  // Track deliberate manual pin selection so scroll only overrides after real user scrolling.
  const manualOverrideRef = useRef<{
    index: number;
    settled: boolean;
    scrollY: number;
  } | null>(null);

  const setProductMetal = useCallback((slug: string, metal: MetalKey) => {
    setMetals((prev) => (prev[slug] === metal ? prev : { ...prev, [slug]: metal }));
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;

    let rafId = 0;

    const updateFromScroll = () => {
      rafId = 0;
      if (window.innerWidth < 900) return;
      const runway = runwayRef.current;
      const frame = frameRef.current;
      if (!runway || !frame) return;

      const totalTravel = Math.max(1, runway.offsetHeight - frame.offsetHeight);
      const rect = runway.getBoundingClientRect();
      const scrolled = 56 - rect.top;

      if (
        manualOverrideRef.current !== null &&
        Math.abs(window.scrollY - manualOverrideRef.current.scrollY) > 40
      ) {
        manualOverrideRef.current = null;
      }

      if (manualOverrideRef.current !== null) return;

      const s = clamp01(scrolled / totalTravel);
      const nextSettle = smoothstep(SETTLE_START, SETTLE_END, s);
      setSettleT((prev) => (Math.abs(prev - nextSettle) > 0.004 ? nextSettle : prev));

      const count = Math.max(1, products.length);
      const stageProgress = clamp01(s / SETTLE_START);
      const nextIndex = Math.min(count - 1, Math.floor(stageProgress * count));
      setActiveIndex((prev) => (prev !== nextIndex ? nextIndex : prev));
    };

    const onScroll = () => {
      if (rafId === 0) {
        rafId = window.requestAnimationFrame(updateFromScroll);
      }
    };

    updateFromScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);

    return () => {
      if (rafId !== 0) window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [products.length]);

  const scrollToRunwayFraction = useCallback((fraction: number) => {
    const runway = runwayRef.current;
    const frame = frameRef.current;
    if (!runway || !frame || typeof window === "undefined") return;
    const totalTravel = Math.max(1, runway.offsetHeight - frame.offsetHeight);
    const runwayTop = runway.getBoundingClientRect().top + window.scrollY;
    const targetTop = Math.max(0, runwayTop - 56 + fraction * totalTravel);
    window.scrollTo({ top: targetTop, behavior: "smooth" });
  }, []);

  const handleSelectSpecimen = useCallback(
    (index: number) => {
      setActiveIndex(index);
      setSettleT(0);
      const stop = FORM_STOPS[index] ?? 0;
      const runway = runwayRef.current;
      const frame = frameRef.current;
      if (runway && frame && typeof window !== "undefined") {
        const totalTravel = Math.max(1, runway.offsetHeight - frame.offsetHeight);
        const runwayTop = runway.getBoundingClientRect().top + window.scrollY;
        const targetTop = Math.max(0, runwayTop - 56 + stop * totalTravel);
        manualOverrideRef.current = {
          index,
          settled: false,
          scrollY: targetTop,
        };
        window.scrollTo({ top: targetTop, behavior: "smooth" });
      }
    },
    []
  );

  const handleJumpToSettled = useCallback(() => {
    setSettleT(1);
    const runway = runwayRef.current;
    const frame = frameRef.current;
    if (runway && frame && typeof window !== "undefined") {
      const totalTravel = Math.max(1, runway.offsetHeight - frame.offsetHeight);
      const runwayTop = runway.getBoundingClientRect().top + window.scrollY;
      const targetTop = Math.max(0, runwayTop - 56 + 0.94 * totalTravel);
      manualOverrideRef.current = {
        index: activeIndex,
        settled: true,
        scrollY: targetTop,
      };
      scrollToRunwayFraction(0.94);
    }
  }, [activeIndex, scrollToRunwayFraction]);

  const handleReplayShowcase = useCallback(() => {
    handleSelectSpecimen(0);
  }, [handleSelectSpecimen]);

  const handleRailKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
      const count = products.length;
      let next = -1;
      if (e.key === "ArrowDown" || e.key === "ArrowRight") {
        next = (index + 1) % count;
      } else if (e.key === "ArrowUp" || e.key === "ArrowLeft") {
        next = (index - 1 + count) % count;
      } else if (e.key === "Home") {
        next = 0;
      } else if (e.key === "End") {
        next = count - 1;
      }
      if (next === -1) return;
      e.preventDefault();
      handleSelectSpecimen(next);
      const tablist = e.currentTarget.closest('[role="tablist"]');
      const buttons = tablist?.querySelectorAll<HTMLButtonElement>('[role="tab"]');
      buttons?.[next]?.focus();
    },
    [handleSelectSpecimen, products.length]
  );

  const activeProduct = products[activeIndex] ?? products[0];
  const activeMetal: MetalKey = activeProduct
    ? (metals[activeProduct.slug] ?? "steel")
    : "steel";
  const activeMedia = activeProduct
    ? getProductMetalMedia(
        activeProduct.slug,
        activeMetal,
        activeProduct.images?.[0]?.src
      )
    : null;

  const isSettled = settleT >= 0.55;
  const stageOpacity = 1 - smoothstep(0.0, 0.72, settleT);
  const gridOpacity = smoothstep(0.28, 1.0, settleT);
  const fanProgress = 1 - smoothstep(0.2, 1.0, settleT);
  const customizeLabel = tCard("customize").replace(/\s*→\s*$/, "");

  const activeHref = activeProduct
    ? `/shop/${activeProduct.slug}?metal=${encodeURIComponent(
        getMetalQueryParam(activeMetal)
      )}`
    : "/shop";

  return (
    <ShowcaseRunway ref={runwayRef} id="shop" aria-label={t("stageAria")}>
      <StickyFrame ref={frameRef}>
        <Inner>
          <HeaderBar>
            <HeadCopy>
              <h2>
                {t.rich("titleRich", {
                  em: (chunks) => <em>{chunks}</em>,
                })}
              </h2>
              <p>{t("subtitle")}</p>
            </HeadCopy>

            <HeaderMeta>
              <IndexCounter>
                {isSettled
                  ? t("allFormsLabel")
                  : `0${activeIndex + 1} / 0${products.length}`}
              </IndexCounter>
              <ModeToggleBtn
                type="button"
                onClick={isSettled ? handleReplayShowcase : handleJumpToSettled}
              >
                <span>{isSettled ? t("replayShowcase") : t("compareAll")}</span>
                {!isSettled && <ArrowRightIcon size={12} />}
              </ModeToggleBtn>
            </HeaderMeta>
          </HeaderBar>

          <DesktopMorphArea>
            <StageLayer
              $interactive={!isSettled}
              aria-hidden={isSettled}
              style={{
                opacity: stageOpacity,
                transform: `scale(${(1 - settleT * 0.018).toFixed(4)})`,
                visibility: stageOpacity < 0.02 ? "hidden" : "visible",
              }}
            >
              <StageFrame>
                <CornerTicks tone="gold" size={10} inset={8} />
                <StageColumns>
                  {products.map((product, index) => {
                    const isActive = index === activeIndex;
                    const formMetal = metals[product.slug] ?? "steel";
                    const media = getProductMetalMedia(
                      product.slug,
                      formMetal,
                      product.images?.[0]?.src
                    );
                    const numLabel = `0${index + 1}`;
                    return (
                      <SpecimenColumn
                        key={product.slug}
                        $active={isActive}
                        onClick={() => handleSelectSpecimen(index)}
                      >
                        {media && (
                          <Image
                            src={media.src}
                            alt={product.images?.[0]?.alt ?? product.name}
                            fill
                            sizes="(max-width: 1280px) 40vw, 520px"
                            style={
                              media.objectPosition
                                ? { objectPosition: media.objectPosition }
                                : undefined
                            }
                          />
                        )}
                        <ColumnVeil $active={isActive} aria-hidden="true" />
                        <CircularPin
                          type="button"
                          $active={isActive}
                          $top={PIN_TOP_POSITIONS[index] ?? 26}
                          aria-pressed={isActive}
                          aria-label={t("pinAria", {
                            num: numLabel,
                            name: product.name,
                          })}
                          tabIndex={isSettled ? -1 : 0}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleSelectSpecimen(index);
                          }}
                        >
                          {numLabel}
                        </CircularPin>
                      </SpecimenColumn>
                    );
                  })}
                </StageColumns>

                {activeProduct && (
                  <FloatingProductCard aria-live="polite">
                    <CornerTicks tone="light" size={8} inset={6} />
                    <FloatTop>
                      <FloatThumb>
                        {activeMedia && (
                          <Image
                            src={activeMedia.src}
                            alt={
                              activeProduct.images?.[0]?.alt ?? activeProduct.name
                            }
                            fill
                            sizes="80px"
                            style={
                              activeMedia.objectPosition
                                ? { objectPosition: activeMedia.objectPosition }
                                : undefined
                            }
                          />
                        )}
                      </FloatThumb>
                      <FloatInfo>
                        <FloatSpec>
                          0{activeIndex + 1} / 0{products.length}
                        </FloatSpec>
                        <FloatTitle>{activeProduct.name}</FloatTitle>
                        <FloatTagline>{activeProduct.tagline}</FloatTagline>
                      </FloatInfo>
                    </FloatTop>

                    <FloatMetals role="group" aria-label={t("metalAria")}>
                      <FloatMetalBtn
                        type="button"
                        $active={activeMetal === "steel"}
                        aria-pressed={activeMetal === "steel"}
                        tabIndex={isSettled ? -1 : 0}
                        onClick={() => setProductMetal(activeProduct.slug, "steel")}
                      >
                        <FloatDot $metal="steel" aria-hidden="true" />
                        <span>{activeProduct.metals[0] ?? t("steel")}</span>
                      </FloatMetalBtn>
                      <FloatMetalBtn
                        type="button"
                        $active={activeMetal === "brass"}
                        aria-pressed={activeMetal === "brass"}
                        tabIndex={isSettled ? -1 : 0}
                        onClick={() => setProductMetal(activeProduct.slug, "brass")}
                      >
                        <FloatDot $metal="brass" aria-hidden="true" />
                        <span>{activeProduct.metals[1] ?? t("brass")}</span>
                      </FloatMetalBtn>
                    </FloatMetals>

                    <FloatFoot>
                      <FloatPrice>
                        {tCard("priceFrom", { price: activeProduct.priceFrom })}
                      </FloatPrice>
                      <FloatCta
                        href={activeHref}
                        tabIndex={isSettled ? -1 : 0}
                      >
                        <span>{customizeLabel}</span>
                        <ArrowRightIcon size={13} />
                      </FloatCta>
                    </FloatFoot>
                  </FloatingProductCard>
                )}
              </StageFrame>

              <SelectorRail role="tablist" aria-label={t("selectorAria")}>
                <CornerTicks tone="light" size={8} inset={6} />
                <RailProgress
                  $ratio={(activeIndex + 1) / Math.max(1, products.length)}
                  aria-hidden="true"
                />
                {products.map((product, index) => {
                  const isActive = index === activeIndex;
                  return (
                    <RailBtn
                      key={product.slug}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      tabIndex={isSettled ? -1 : isActive ? 0 : -1}
                      $active={isActive}
                      onClick={() => handleSelectSpecimen(index)}
                      onKeyDown={(e) => handleRailKeyDown(e, index)}
                    >
                      <RailNum $active={isActive}>0{index + 1}</RailNum>
                      <RailName $active={isActive}>{product.name}</RailName>
                    </RailBtn>
                  );
                })}
              </SelectorRail>
            </StageLayer>

            <SettledLayer
              $interactive={isSettled}
              aria-hidden={!isSettled}
              style={{
                opacity: gridOpacity,
                visibility: gridOpacity < 0.02 ? "hidden" : "visible",
              }}
            >
              <SettledGrid>
                {products.map((product, index) => {
                  const spreadX = (index - (products.length - 1) / 2) * -16 * fanProgress;
                  const liftY = 20 * fanProgress;
                  return (
                    <FanSlot
                      key={product.slug}
                      style={{
                        transform: `translate3d(${spreadX.toFixed(1)}px, ${liftY.toFixed(
                          1
                        )}px, 0)`,
                      }}
                    >
                      <ProductCard
                        product={product}
                        metal={metals[product.slug] ?? "steel"}
                        onMetalChange={(next) =>
                          setProductMetal(product.slug, next)
                        }
                        compact
                        noReveal
                      />
                    </FanSlot>
                  );
                })}
              </SettledGrid>
              <SettledFooter>
                <ButtonLink href="/shop" variant="ghost">
                  {t("viewAll")}
                </ButtonLink>
              </SettledFooter>
            </SettledLayer>
          </DesktopMorphArea>

          <StaticGridWrap>
            <ProductCarousel>
              {products.map((product) => (
                <ProductCard
                  key={product.slug}
                  product={product}
                  metal={metals[product.slug] ?? "steel"}
                  onMetalChange={(next) => setProductMetal(product.slug, next)}
                />
              ))}
            </ProductCarousel>
            <StaticFooter>
              <ButtonLink href="/shop" variant="ghost">
                {t("viewAll")}
              </ButtonLink>
            </StaticFooter>
          </StaticGridWrap>
        </Inner>
      </StickyFrame>
    </ShowcaseRunway>
  );
}
