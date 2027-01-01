"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import styled from "@emotion/styled";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import {
  useOptionalAtelierShowcase,
  type AtelierMetal,
  type AtelierPieceSlug,
} from "@/components/context/AtelierShowcaseContext";
import { ArrowDownIcon, ArrowRightIcon } from "@/components/ui/Icons";
import { salon } from "./salonTokens";

type MetalKey = AtelierMetal;
type RimTone = "steel" | "brass";

interface PieceDef {
  index: number;
  num: string;
  slug: AtelierPieceSlug;
  i18nKey: "collarTag" | "keychain" | "necklace" | "bracelet";
  price: number;
  /** Scroll runway progress [0..1] where this piece is centered. */
  scrollStop: number;
}

const PIECES: readonly PieceDef[] = [
  {
    index: 0,
    num: "01",
    slug: "collar-tags",
    i18nKey: "collarTag",
    price: 49,
    scrollStop: 0.0,
  },
  {
    index: 1,
    num: "02",
    slug: "keychains",
    i18nKey: "keychain",
    price: 44,
    scrollStop: 0.3,
  },
  {
    index: 2,
    num: "03",
    slug: "necklaces",
    i18nKey: "necklace",
    price: 69,
    scrollStop: 0.56,
  },
  {
    index: 3,
    num: "04",
    slug: "bracelets",
    i18nKey: "bracelet",
    price: 59,
    scrollStop: 0.77,
  },
] as const;

const tablet = "@media (max-width: 1120px)";
const mobile = "@media (max-width: 720px)";

// Single pinned scroll runway driving continuous 60fps canvas scrub across
// 4 product piece states (01 Collar Tag -> 02 Keychain -> 03 Necklace -> 04 Bracelet)
// followed by a seamless 4-column formation exit directly into #shop.
const HeroRunway = styled.section`
  position: relative;
  height: calc(clamp(620px, calc(100svh - 56px), 960px) + 2150px);
  background: ${salon.bg};

  ${mobile} {
    height: calc(calc(100svh - 56px) + 1700px);
  }

  @media (prefers-reduced-motion: reduce) {
    height: auto;
  }
`;

const StickyStage = styled.div`
  position: sticky;
  top: 56px;
  height: clamp(620px, calc(100svh - 56px), 960px);
  width: 100%;
  overflow: hidden;
  background: ${salon.bg};
  --exit: 0;
  --p: 0;

  ${mobile} {
    height: calc(100svh - 56px);
    min-height: 540px;
    max-height: none;
  }

  @media (prefers-reduced-motion: reduce) {
    position: relative;
    top: 0;
    height: clamp(600px, calc(100svh - 56px), 880px);
    min-height: 560px;

    ${mobile} {
      height: calc(100svh - 56px);
      min-height: 560px;
    }
  }
`;

const VisualLayer = styled.div`
  position: absolute;
  inset: 0;
  overflow: hidden;
  background: ${salon.bg};
  isolation: isolate;
  transform: translateZ(0);
`;

const FallbackPicture = styled.picture`
  position: absolute;
  inset: 0;
  display: block;
  width: 100%;
  height: 100%;
  pointer-events: none;
`;

const FallbackTray = styled.img`
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center center;
  display: block;
  user-select: none;
  pointer-events: none;
`;

const StageCanvas = styled("canvas", {
  shouldForwardProp: (prop) => prop !== "$ready",
})<{ $ready: boolean }>`
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  display: block;
  opacity: ${(p) => (p.$ready ? 1 : 0)};
  pointer-events: none;
`;

// Soft parchment feather at the very bottom edge so the tray dissolves
// seamlessly into #shop below without an abrupt seam or hard bar.
const StageEdgeVeil = styled.div`
  position: absolute;
  inset: 0;
  pointer-events: none;
  background: linear-gradient(
    180deg,
    rgba(247, 243, 236, 0.16) 0%,
    rgba(247, 243, 236, 0) 14%,
    rgba(247, 243, 236, 0) 82%,
    rgba(247, 243, 236, 0.72) 94%,
    rgba(247, 243, 236, 1) 100%
  );
`;

// Editorial top-left title lockup over the sunlit upper-left parchment linen margin.
const HeadlineWrap = styled.div`
  position: absolute;
  top: 22px;
  left: 28px;
  z-index: 6;
  max-width: 340px;
  pointer-events: none;
  opacity: calc(1 - var(--exit, 0));
  transform: translate3d(0, calc(var(--exit, 0) * -10px), 0);

  ${tablet} {
    top: 18px;
    left: 20px;
    max-width: 280px;
  }

  ${mobile} {
    top: 62px;
    left: 16px;
    right: 16px;
    max-width: none;
  }
`;

const Headline = styled.h1`
  font-family: ${salon.serif};
  font-weight: 400;
  font-size: clamp(1.85rem, 2.3vw, 2.5rem);
  line-height: 1.04;
  letter-spacing: -0.02em;
  color: ${salon.ink};
  text-shadow: 0 1px 16px rgba(247, 243, 236, 0.92);

  ${tablet} {
    font-size: clamp(1.5rem, 2.15vw, 2.05rem);
  }

  ${mobile} {
    font-size: clamp(1.5rem, 5.8vw, 1.85rem);
    line-height: 1.06;
  }
`;

// Interactive pin layer spanning the sticky stage; individual circular pins
// track each animated piece's live coordinates via GPU translate3d transforms.
const PinsLayer = styled("div", {
  shouldForwardProp: (prop) => prop !== "$exiting" && prop !== "$ready",
})<{ $exiting: boolean; $ready: boolean }>`
  position: absolute;
  inset: 0;
  z-index: 7;
  pointer-events: none;
  opacity: ${(p) => (p.$ready ? "calc(1 - var(--exit, 0) * 1.15)" : "0")};
  transition: opacity 0.24s cubic-bezier(0.16, 1, 0.3, 1);
  visibility: ${(p) => (p.$exiting ? "hidden" : "visible")};
`;

const PinButton = styled("button", {
  shouldForwardProp: (prop) =>
    prop !== "$active" && prop !== "$exiting",
})<{ $active: boolean; $exiting: boolean }>`
  position: absolute;
  top: 0;
  left: 0;
  width: 44px;
  height: 44px;
  padding: 0;
  border: 0;
  background: transparent;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  pointer-events: ${(p) => (p.$exiting ? "none" : "auto")};
  -webkit-tap-highlight-color: transparent;
  will-change: transform;

  &:focus-visible {
    outline: none;
  }

  &:focus-visible [data-pin-disc] {
    outline: 2px solid ${salon.accent};
    outline-offset: 3px;
  }

  &:hover [data-pin-disc],
  &:focus-visible [data-pin-disc] {
    border-color: ${salon.gold};
    background: ${salon.ink};
    color: ${salon.bgElevated};
  }

  &:hover [data-pin-ring],
  &:focus-visible [data-pin-ring] {
    opacity: 1;
    transform: scale(1);
  }

  &:hover [data-pin-tip],
  &:focus-visible [data-pin-tip] {
    opacity: 1;
    transform: translate3d(0, -50%, 0);
  }
`;

const PinRing = styled("span", {
  shouldForwardProp: (prop) => prop !== "$active",
})<{ $active: boolean }>`
  position: absolute;
  width: 42px;
  height: 42px;
  border-radius: 50%;
  border: 1px solid ${salon.gold};
  opacity: ${(p) => (p.$active ? 1 : 0)};
  transform: scale(${(p) => (p.$active ? 1 : 0.86)});
  transition: opacity 0.24s cubic-bezier(0.16, 1, 0.3, 1),
    transform 0.28s cubic-bezier(0.16, 1, 0.3, 1);
  pointer-events: none;

  @media (prefers-reduced-motion: reduce) {
    transition: opacity 0.16s ease;
    transform: none;
  }
`;

const PinDisc = styled("span", {
  shouldForwardProp: (prop) => prop !== "$active",
})<{ $active: boolean }>`
  position: relative;
  width: 32px;
  height: 32px;
  border-radius: 50%;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-family: ${salon.mono};
  font-size: 0.72rem;
  font-weight: 500;
  letter-spacing: 0.04em;
  font-variant-numeric: tabular-nums;
  border: 1px solid
    ${(p) => (p.$active ? salon.ink : "rgba(212, 198, 178, 0.92)")};
  background: ${(p) =>
    p.$active ? salon.ink : "rgba(255, 253, 249, 0.9)"};
  backdrop-filter: blur(12px);
  color: ${(p) => (p.$active ? salon.bgElevated : salon.ink)};
  box-shadow: ${(p) =>
    p.$active
      ? "0 8px 20px -10px rgba(43, 38, 32, 0.52)"
      : "0 6px 16px -10px rgba(43, 38, 32, 0.32)"};
  transition: background 0.22s cubic-bezier(0.16, 1, 0.3, 1),
    color 0.22s cubic-bezier(0.16, 1, 0.3, 1),
    border-color 0.22s cubic-bezier(0.16, 1, 0.3, 1),
    box-shadow 0.22s cubic-bezier(0.16, 1, 0.3, 1);

  ${mobile} {
    width: 30px;
    height: 30px;
    font-size: 0.68rem;
  }
`;

// Quiet hover tooltip anchored cleanly to the right of each pin on desktop.
const PinTooltip = styled("span", {
  shouldForwardProp: (prop) => prop !== "$alignLeft",
})<{ $alignLeft: boolean }>`
  position: absolute;
  top: 50%;
  ${(p) => (p.$alignLeft ? "right: calc(100% + 6px);" : "left: calc(100% + 6px);")}
  transform: translate3d(
    ${(p) => (p.$alignLeft ? "4px" : "-4px")},
    -50%,
    0
  );
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 5px 10px;
  border-radius: 999px;
  background: rgba(255, 253, 249, 0.94);
  backdrop-filter: blur(14px);
  border: 1px solid ${salon.lineStrong};
  box-shadow: ${salon.shadowSm};
  color: ${salon.ink};
  font-family: ${salon.sans};
  font-size: 0.75rem;
  font-weight: 500;
  white-space: nowrap;
  opacity: 0;
  pointer-events: none;
  transition: opacity 0.2s cubic-bezier(0.16, 1, 0.3, 1),
    transform 0.22s cubic-bezier(0.16, 1, 0.3, 1);

  ${mobile} {
    display: none;
  }

  @media (prefers-reduced-motion: reduce) {
    transition: opacity 0.14s ease;
    transform: translate3d(0, -50%, 0);
  }
`;

const PinTipPrice = styled.span`
  font-family: ${salon.mono};
  font-size: 0.7rem;
  color: ${salon.accent};
  font-variant-numeric: tabular-nums;
`;

// Right-side vertical selector rail (echoing the reference right-edge rail in
// Tailtelier's translucent parchment & hairline vocabulary).
const SelectorRail = styled("div", {
  shouldForwardProp: (prop) => prop !== "$exiting",
})<{ $exiting: boolean }>`
  position: absolute;
  right: 28px;
  top: 50%;
  transform: translate3d(0, calc(-50% + var(--exit, 0) * 14px), 0);
  z-index: 8;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 24px;
  padding: 16px 34px 16px 16px;
  background: rgba(255, 253, 249, 0.86);
  backdrop-filter: blur(16px);
  border: 1px solid rgba(212, 198, 178, 0.84);
  border-radius: ${salon.radius};
  box-shadow: 0 14px 36px -22px rgba(43, 38, 32, 0.26);
  opacity: calc(1 - var(--exit, 0));
  pointer-events: ${(p) => (p.$exiting ? "none" : "auto")};

  &::before {
    content: "";
    position: absolute;
    right: 17px;
    top: 24px;
    bottom: 24px;
    width: 1px;
    background: ${salon.lineStrong};
  }

  ${tablet} {
    right: 16px;
    gap: 20px;
    padding: 14px 30px 14px 14px;

    &::before {
      right: 15px;
      top: 22px;
      bottom: 22px;
    }
  }

  ${mobile} {
    top: 0;
    left: 0;
    right: 0;
    transform: none;
    flex-direction: row;
    justify-content: space-between;
    align-items: center;
    padding: 4px 10px 8px;
    gap: 4px;
    border: 0;
    border-bottom: 1px solid ${salon.line};
    border-radius: 0;
    box-shadow: none;
    background: rgba(255, 253, 249, 0.92);

    &::before {
      display: none;
    }
  }
`;

const RailProgress = styled.span`
  position: absolute;
  right: 17px;
  top: 24px;
  bottom: 24px;
  width: 1px;
  background: ${salon.accent};
  transform-origin: top center;
  transform: scaleY(var(--p, 0));
  pointer-events: none;

  ${tablet} {
    right: 15px;
    top: 22px;
    bottom: 22px;
  }

  ${mobile} {
    left: 0;
    right: 0;
    top: auto;
    bottom: -1px;
    width: auto;
    height: 1.5px;
    transform-origin: left center;
    transform: scaleX(var(--p, 0));
  }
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
  transition: color 0.2s cubic-bezier(0.16, 1, 0.3, 1);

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
    right: ${(p) => (p.$active ? "-22px" : "-20px")};
    top: 50%;
    transform: translateY(-50%);
    width: ${(p) => (p.$active ? "11px" : "6px")};
    height: ${(p) => (p.$active ? "11px" : "6px")};
    border-radius: 50%;
    border: ${(p) => (p.$active ? `1.5px solid ${salon.accent}` : "none")};
    background: ${(p) =>
      p.$active
        ? `radial-gradient(circle, ${salon.accent} 0 2px, ${salon.bgElevated} 2.4px 100%)`
        : salon.lineStrong};
    transition: background 0.2s ease, border-color 0.2s ease;
  }

  ${tablet} {
    &::after {
      right: ${(p) => (p.$active ? "-20px" : "-18px")};
    }
  }

  ${mobile} {
    align-items: center;
    justify-content: center;
    text-align: center;
    flex: 1;
    min-height: 40px;
    padding: 4px 2px;

    &::after {
      display: none;
    }
  }
`;

const RailMeta = styled.span`
  display: inline-flex;
  align-items: baseline;
  gap: 6px;
`;

const RailNum = styled("span", {
  shouldForwardProp: (prop) => prop !== "$active",
})<{ $active: boolean }>`
  font-family: ${salon.mono};
  font-size: 0.72rem;
  letter-spacing: 0.06em;
  font-variant-numeric: tabular-nums;
  color: ${(p) => (p.$active ? salon.accent : "inherit")};
`;

const RailPrice = styled.span`
  font-family: ${salon.mono};
  font-size: 0.68rem;
  color: ${salon.inkMuted};
  font-variant-numeric: tabular-nums;

  ${mobile} {
    display: none;
  }
`;

const RailLabel = styled("span", {
  shouldForwardProp: (prop) => prop !== "$active",
})<{ $active: boolean }>`
  font-family: ${salon.sans};
  font-size: 0.8rem;
  font-weight: ${(p) => (p.$active ? 600 : 400)};
  white-space: nowrap;

  ${mobile} {
    font-size: 0.7rem;
  }
`;

// Floating translucent bottom-left info card with hairline borders, metal
// finish switcher, reverse engraving toggle (on Collar Tag), and Customize CTA.
const InfoCard = styled("aside", {
  shouldForwardProp: (prop) => prop !== "$exiting",
})<{ $exiting: boolean }>`
  position: absolute;
  left: 28px;
  bottom: 54px;
  z-index: 8;
  width: min(416px, calc(100% - 56px));
  padding: 16px 18px;
  border-radius: ${salon.radius};
  background: rgba(255, 253, 249, 0.88);
  backdrop-filter: blur(18px);
  border: 1px solid ${salon.lineStrong};
  box-shadow: ${salon.shadow};
  display: flex;
  flex-direction: column;
  gap: 12px;
  opacity: calc(1 - var(--exit, 0));
  transform: translate3d(0, calc(var(--exit, 0) * 18px), 0);
  pointer-events: ${(p) => (p.$exiting ? "none" : "auto")};

  ${tablet} {
    left: 20px;
    bottom: 52px;
    width: min(368px, calc(100% - 40px));
  }

  ${mobile} {
    left: 12px;
    right: 12px;
    bottom: 50px;
    width: auto;
    padding: 12px 14px;
    gap: 10px;
  }
`;

const CardTop = styled.div`
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
`;

const CardTitleGroup = styled.div`
  display: flex;
  align-items: baseline;
  gap: 10px;
  min-width: 0;
`;

const CardNum = styled.span`
  font-family: ${salon.mono};
  font-size: 0.74rem;
  font-weight: 500;
  letter-spacing: 0.08em;
  color: ${salon.accent};
  font-variant-numeric: tabular-nums;
  flex-shrink: 0;
`;

const CardTitle = styled.h2`
  font-family: ${salon.serif};
  font-weight: 400;
  font-size: 1.48rem;
  line-height: 1.08;
  letter-spacing: -0.015em;
  color: ${salon.ink};
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;

  ${mobile} {
    font-size: 1.24rem;
  }
`;

const CardPriceWrap = styled.div`
  display: inline-flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
`;

const CardPrice = styled.span`
  font-family: ${salon.mono};
  font-size: 0.92rem;
  font-weight: 500;
  color: ${salon.ink};
  font-variant-numeric: tabular-nums;
`;

const FlipToggle = styled("button", {
  shouldForwardProp: (prop) => prop !== "$active",
})<{ $active: boolean }>`
  padding: 3px 9px;
  border-radius: 999px;
  border: 1px solid ${(p) => (p.$active ? salon.gold : salon.lineStrong)};
  background: ${(p) =>
    p.$active ? "rgba(176, 141, 87, 0.14)" : "rgba(247, 243, 236, 0.72)"};
  color: ${(p) => (p.$active ? salon.accent : salon.inkSoft)};
  font-family: ${salon.sans};
  font-size: 0.7rem;
  font-weight: 500;
  cursor: pointer;
  white-space: nowrap;
  transition: border-color 0.18s ease, background 0.18s ease, color 0.18s ease;

  &:hover {
    border-color: ${salon.gold};
    color: ${salon.ink};
  }

  &:focus-visible {
    outline: 2px solid ${salon.accent};
    outline-offset: 2px;
  }
`;

const CardSpec = styled.p`
  font-family: ${salon.sans};
  font-size: 0.82rem;
  line-height: 1.45;
  color: ${salon.inkSoft};

  ${mobile} {
    font-size: 0.77rem;
  }
`;

const CardDivider = styled.div`
  height: 1px;
  background: ${salon.line};
  width: 100%;
`;

const CardActions = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;

  ${mobile} {
    gap: 8px;
  }
`;

const MetalToggle = styled.div`
  display: inline-flex;
  align-items: center;
  padding: 2px;
  border-radius: 999px;
  background: rgba(247, 243, 236, 0.92);
  border: 1px solid ${salon.line};
  flex-shrink: 0;
`;

const MetalBtn = styled("button", {
  shouldForwardProp: (prop) => prop !== "$active",
})<{ $active: boolean }>`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  border: 0;
  border-radius: 999px;
  padding: 6px 10px;
  background: ${(p) => (p.$active ? salon.card : "transparent")};
  box-shadow: ${(p) =>
    p.$active ? "0 1px 3px rgba(43, 38, 32, 0.14)" : "none"};
  color: ${(p) => (p.$active ? salon.ink : salon.inkSoft)};
  font-family: ${salon.sans};
  font-size: 0.74rem;
  font-weight: ${(p) => (p.$active ? 600 : 400)};
  cursor: pointer;
  white-space: nowrap;
  transition: background 0.18s cubic-bezier(0.16, 1, 0.3, 1),
    color 0.18s ease, box-shadow 0.18s ease;

  &:hover {
    color: ${salon.ink};
  }

  &:focus-visible {
    outline: 2px solid ${salon.accent};
    outline-offset: 1px;
  }

  ${mobile} {
    padding: 6px 9px;
    font-size: 0.72rem;
  }
`;

const SwatchDot = styled("span", {
  shouldForwardProp: (prop) => prop !== "$metal",
})<{ $metal: MetalKey }>`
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

const CustomizeCta = styled(Link)`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 8px 15px;
  border-radius: 999px;
  background: ${salon.btnBg};
  color: ${salon.btnInk};
  font-family: ${salon.sans};
  font-size: 0.8rem;
  font-weight: 600;
  letter-spacing: 0.01em;
  text-decoration: none;
  white-space: nowrap;
  margin-left: auto;
  transition: background 0.18s ease, transform 0.2s cubic-bezier(0.16, 1, 0.3, 1),
    box-shadow 0.2s ease;

  &:hover {
    background: ${salon.btnHover};
    transform: translateY(-1px);
    box-shadow: ${salon.shadowSm};
  }

  &:active {
    transform: translateY(0);
  }

  &:focus-visible {
    outline: 2px solid ${salon.accent};
    outline-offset: 2px;
  }

  @media (prefers-reduced-motion: reduce) {
    transition: background 0.18s ease;

    &:hover,
    &:active {
      transform: none;
    }
  }
`;

const ScrollCue = styled("a", {
  shouldForwardProp: (prop) => prop !== "$exiting",
})<{ $exiting: boolean }>`
  position: absolute;
  right: 28px;
  bottom: 58px;
  z-index: 6;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 12px;
  border-radius: 999px;
  background: rgba(255, 253, 249, 0.82);
  backdrop-filter: blur(12px);
  border: 1px solid ${salon.line};
  font-family: ${salon.sans};
  font-size: 0.76rem;
  color: ${salon.inkSoft};
  white-space: nowrap;
  opacity: calc((1 - var(--exit, 0)) * 0.92);
  pointer-events: ${(p) => (p.$exiting ? "none" : "auto")};
  transition: color 0.16s ease, border-color 0.16s ease;

  &:hover {
    color: ${salon.ink};
    border-color: ${salon.gold};
  }

  &:focus-visible {
    outline: 2px solid ${salon.accent};
    outline-offset: 2px;
  }

  ${tablet} {
    display: none;
  }
`;

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

function easeOutCubic(t: number): number {
  const u = 1 - clamp01(t);
  return 1 - u * u * u;
}

/**
 * Traces a classic, warm organic jeweler's heart silhouette centered at (cx, cy).
 */
function traceHeart(
  c: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  s: number
) {
  c.beginPath();
  c.moveTo(cx, cy + s * 0.84);
  c.bezierCurveTo(
    cx - s * 1.14,
    cy + s * 0.14,
    cx - s * 1.08,
    cy - s * 0.78,
    cx - s * 0.45,
    cy - s * 0.82
  );
  c.bezierCurveTo(
    cx - s * 0.14,
    cy - s * 0.84,
    cx - s * 0.02,
    cy - s * 0.56,
    cx,
    cy - s * 0.4
  );
  c.bezierCurveTo(
    cx + s * 0.02,
    cy - s * 0.56,
    cx + s * 0.14,
    cy - s * 0.84,
    cx + s * 0.45,
    cy - s * 0.82
  );
  c.bezierCurveTo(
    cx + s * 1.08,
    cy - s * 0.78,
    cx + s * 1.14,
    cy + s * 0.14,
    cx,
    cy + s * 0.84
  );
  c.closePath();
}

/**
 * Carves Tailtelier's signature recessed heart, serif name, and companion
 * inscription into the brushed metal Collar Tag reverse.
 */
function paintReverseEngraving(
  octx: CanvasRenderingContext2D,
  w: number,
  h: number,
  metal: MetalKey,
  serifFont: string
) {
  const cx = w * 0.5;
  const cy = h * 0.549;
  const discR = w * 0.3635;
  const isBrass = metal === "brass";

  const rimCatchlight = isBrass
    ? "rgba(255, 243, 206, 0.54)"
    : "rgba(255, 253, 248, 0.58)";
  const deepEtch = isBrass
    ? "rgba(44, 31, 12, 0.86)"
    : "rgba(22, 24, 29, 0.86)";
  const softEtch = isBrass
    ? "rgba(54, 39, 17, 0.74)"
    : "rgba(30, 33, 39, 0.74)";
  const innerShadow = isBrass
    ? "rgba(22, 15, 5, 0.52)"
    : "rgba(10, 12, 15, 0.54)";

  const heartX = cx;
  const heartY = cy - discR * 0.33;
  const heartSize = discR * 0.19;

  octx.save();
  octx.translate(1.8, 2.2);
  traceHeart(octx, heartX, heartY, heartSize);
  octx.fillStyle = rimCatchlight;
  octx.fill();
  octx.restore();

  octx.save();
  traceHeart(octx, heartX, heartY, heartSize);
  octx.globalCompositeOperation = "multiply";
  const heartGrad = octx.createRadialGradient(
    heartX - heartSize * 0.25,
    heartY - heartSize * 0.25,
    heartSize * 0.08,
    heartX,
    heartY,
    heartSize * 1.1
  );
  if (isBrass) {
    heartGrad.addColorStop(0, "rgba(74, 54, 24, 0.84)");
    heartGrad.addColorStop(0.65, "rgba(46, 32, 13, 0.9)");
    heartGrad.addColorStop(1, "rgba(30, 20, 7, 0.94)");
  } else {
    heartGrad.addColorStop(0, "rgba(54, 58, 65, 0.84)");
    heartGrad.addColorStop(0.65, "rgba(30, 33, 39, 0.9)");
    heartGrad.addColorStop(1, "rgba(17, 19, 24, 0.94)");
  }
  octx.fillStyle = heartGrad;
  octx.fill();

  octx.clip();
  octx.globalCompositeOperation = "source-over";
  octx.save();
  octx.translate(2.0, 2.4);
  traceHeart(octx, heartX, heartY, heartSize);
  octx.strokeStyle = innerShadow;
  octx.lineWidth = 4.2;
  octx.stroke();
  octx.restore();
  octx.restore();

  const drawRecessedText = (
    text: string,
    y: number,
    fontSpec: string,
    etchFill: string,
    bevelOffset: number
  ) => {
    octx.save();
    octx.font = fontSpec;
    octx.textAlign = "center";
    octx.textBaseline = "middle";
    octx.fillStyle = rimCatchlight;
    octx.fillText(text, cx + bevelOffset, y + bevelOffset * 1.25);
    octx.globalCompositeOperation = "multiply";
    octx.fillStyle = etchFill;
    octx.fillText(text, cx, y);
    octx.globalCompositeOperation = "source-over";
    octx.fillStyle = isBrass
      ? "rgba(26, 18, 7, 0.28)"
      : "rgba(12, 14, 18, 0.28)";
    octx.fillText(text, cx - bevelOffset * 0.45, y - bevelOffset * 0.5);
    octx.restore();
  };

  const nameSize = Math.round(discR * 0.435);
  drawRecessedText(
    "Milo",
    cy + discR * 0.09,
    `400 ${nameSize}px ${serifFont}`,
    deepEtch,
    1.35
  );

  const ruleY = cy + discR * 0.285;
  const ruleHalfW = discR * 0.13;
  octx.save();
  octx.lineCap = "round";
  octx.strokeStyle = rimCatchlight;
  octx.lineWidth = 1.6;
  octx.beginPath();
  octx.moveTo(cx - ruleHalfW, ruleY + 1.4);
  octx.lineTo(cx + ruleHalfW, ruleY + 1.4);
  octx.stroke();
  octx.globalCompositeOperation = "multiply";
  octx.strokeStyle = softEtch;
  octx.lineWidth = 1.7;
  octx.beginPath();
  octx.moveTo(cx - ruleHalfW, ruleY);
  octx.lineTo(cx + ruleHalfW, ruleY);
  octx.stroke();
  octx.restore();

  const subSize = Math.round(discR * 0.165);
  drawRecessedText(
    "Always loved",
    cy + discR * 0.425,
    `italic 400 ${subSize}px ${serifFont}`,
    softEtch,
    0.95
  );
}

function createEngravedReverseCanvas(
  blank: HTMLImageElement,
  metal: MetalKey,
  serifFont: string
): HTMLCanvasElement | HTMLImageElement {
  try {
    const w = blank.naturalWidth;
    const h = blank.naturalHeight;
    const off = document.createElement("canvas");
    off.width = w;
    off.height = h;
    const octx = off.getContext("2d");
    if (!octx) return blank;
    octx.drawImage(blank, 0, 0, w, h);

    if (metal === "steel") {
      const imgData = octx.getImageData(0, 0, w, h);
      const data = imgData.data;
      for (let i = 0; i < data.length; i += 4) {
        if (data[i + 3] === 0) continue;
        const luma =
          0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
        const contrasted = Math.max(
          0,
          Math.min(255, 126 + (luma - 126) * 1.14)
        );
        data[i] = Math.round(contrasted * 0.96);
        data[i + 1] = Math.round(contrasted * 0.985);
        data[i + 2] = Math.min(255, Math.round(contrasted * 1.03));
      }
      octx.putImageData(imgData, 0, 0);
    }

    paintReverseEngraving(octx, w, h, metal, serifFont);
    return off;
  } catch {
    return blank;
  }
}

/** Samples pure interior sunlit oatmeal-parchment suede for portrait mobile. */
function createPortraitSuedeCanvas(tray: HTMLImageElement): HTMLCanvasElement {
  const off = document.createElement("canvas");
  off.width = 480;
  off.height = 380;
  const octx = off.getContext("2d");
  if (!octx) return off;
  octx.drawImage(tray, 340, 210, 480, 380, 0, 0, 480, 380);
  return off;
}

/** Draws a subtle warm ambient light pool on the suede beneath the active piece. */
function drawWarmAmbientPool(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  intensity: number,
  warmth: number
) {
  if (intensity <= 0.004) return;
  ctx.save();
  const g = Math.round(lerp(252, 244, warmth));
  const b = Math.round(lerp(244, 220, warmth));
  const grad = ctx.createRadialGradient(cx, cy, radius * 0.1, cx, cy, radius);
  grad.addColorStop(0, `rgba(255, ${g}, ${b}, ${intensity})`);
  grad.addColorStop(0.55, `rgba(255, ${g}, ${b}, ${intensity * 0.4})`);
  grad.addColorStop(1, `rgba(255, ${g}, ${b}, 0)`);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/**
 * Draws fine burnished-gold jeweler calibration arcs & hairline ticks around
 * whichever piece is currently focused, echoing Tailtelier's precision craft.
 */
function drawFocusHalo(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  focusWeight: number,
  angleOffset: number
) {
  if (focusWeight <= 0.03) return;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.globalAlpha = focusWeight * 0.78;
  ctx.strokeStyle = "#8a6d3f";
  ctx.lineWidth = Math.max(1.05, radius * 0.011);
  ctx.lineCap = "round";

  const ringR = radius * 1.15;
  const span = Math.PI * 0.68 * focusWeight;

  ctx.save();
  ctx.rotate(angleOffset);
  ctx.beginPath();
  ctx.arc(0, 0, ringR, -Math.PI * 0.74, -Math.PI * 0.74 + span);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(0, 0, ringR, Math.PI * 0.26, Math.PI * 0.26 + span);
  ctx.stroke();

  // Four subtle hair-thin precision caliper ticks
  ctx.globalAlpha = focusWeight * 0.52;
  const tickAngles = [
    -Math.PI * 0.74,
    Math.PI * 0.26,
    -Math.PI * 0.74 + span,
    Math.PI * 0.26 + span,
  ];
  for (const a of tickAngles) {
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    ctx.beginPath();
    ctx.moveTo(ca * (ringR - 3), sa * (ringR - 3));
    ctx.lineTo(ca * (ringR + 6), sa * (ringR + 6));
    ctx.stroke();
  }
  ctx.restore();
  ctx.restore();
}

/** Draws crossfaded Steel/Brass image pair with zero geometry shift. */
function drawMetalPair(
  ctx: CanvasRenderingContext2D,
  steelImg: CanvasImageSource,
  brassImg: CanvasImageSource,
  x: number,
  y: number,
  w: number,
  h: number,
  metalBlend: number
) {
  if (metalBlend <= 0.01) {
    ctx.drawImage(steelImg, x, y, w, h);
  } else if (metalBlend >= 0.99) {
    ctx.drawImage(brassImg, x, y, w, h);
  } else {
    ctx.drawImage(steelImg, x, y, w, h);
    ctx.save();
    ctx.globalAlpha *= metalBlend;
    ctx.drawImage(brassImg, x, y, w, h);
    ctx.restore();
  }
}

/** Draws a calibrated diagonal metallic catchlight clipped to an engraved disc. */
function drawDiscSheen(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  discR: number,
  intensity: number,
  sheenPos: number
) {
  if (intensity <= 0.008) return;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.beginPath();
  ctx.arc(0, 0, discR * 0.98, 0, Math.PI * 2);
  ctx.clip();
  const bandX = sheenPos * discR * 1.2;
  const spec = ctx.createLinearGradient(
    bandX - discR * 0.65,
    -discR,
    bandX + discR * 0.65,
    discR
  );
  spec.addColorStop(0, "rgba(255, 246, 226, 0)");
  spec.addColorStop(0.5, `rgba(255, 245, 222, ${intensity})`);
  spec.addColorStop(1, "rgba(255, 246, 226, 0)");
  ctx.fillStyle = spec;
  ctx.fillRect(-discR, -discR, discR * 2, discR * 2);
  ctx.restore();
}

interface Medallion3DOptions {
  steelFront: CanvasImageSource;
  brassFront: CanvasImageSource;
  steelBack: CanvasImageSource;
  brassBack: CanvasImageSource;
  metalBlend: number;
  cx: number;
  cy: number;
  drawSize: number;
  rollRad: number;
  yawRad: number;
  elevation: number;
  rimTone: RimTone;
  sheenIntensity: number;
  sheenPos: number;
  alpha: number;
}

/**
 * Renders the solid-metal Collar Tag disc with foreshortened 3D Y-axis coin turn,
 * machined extruded rim thickness, elevation-responsive daylight shadow on suede,
 * and seamless Steel <-> Brass crossfading on both portrait front and engraved back.
 */
function drawCollarMedallion3D(
  ctx: CanvasRenderingContext2D,
  opts: Medallion3DOptions
) {
  const {
    steelFront,
    brassFront,
    steelBack,
    brassBack,
    metalBlend,
    cx,
    cy,
    drawSize,
    rollRad,
    yawRad,
    elevation,
    rimTone,
    sheenIntensity,
    sheenPos,
    alpha,
  } = opts;

  if (alpha <= 0.004) return;
  const discR = drawSize * 0.3635;
  const cosY = Math.cos(yawRad);
  const sinY = Math.sin(yawRad);
  const absCos = Math.abs(cosY);
  const absSin = Math.abs(sinY);
  const scaleX = Math.max(0.028, absCos);
  const showingBack = cosY < 0;

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(cx, cy);

  // Soft warm daylight contact shadow on oatmeal suede
  ctx.save();
  const shX = discR * (0.08 + elevation * 0.12);
  const shY = discR * (0.14 + elevation * 0.18);
  const shRadius = discR * (1.18 + elevation * 0.18);
  const shScaleX = Math.max(0.36, 0.36 + 0.64 * absCos);
  ctx.translate(shX, shY);
  ctx.scale(shScaleX, 1);
  const shGrad = ctx.createRadialGradient(
    0,
    0,
    shRadius * 0.4,
    0,
    0,
    shRadius
  );
  shGrad.addColorStop(0, `rgba(43, 34, 24, ${0.38 - elevation * 0.1})`);
  shGrad.addColorStop(0.68, `rgba(43, 34, 24, ${0.16 - elevation * 0.04})`);
  shGrad.addColorStop(1, "rgba(43, 34, 24, 0)");
  ctx.fillStyle = shGrad;
  ctx.beginPath();
  ctx.arc(0, 0, shRadius, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.rotate(rollRad);

  const thickness = discR * 0.145;
  const xNear = (showingBack ? -0.5 : 0.5) * thickness * sinY;
  const xFar = -xNear;

  // Machined solid-metal extruded coin edge during any 3D turn
  if (absSin > 0.022) {
    const rimGrad = ctx.createLinearGradient(0, -discR, 0, discR);
    if (rimTone === "brass") {
      rimGrad.addColorStop(0, "#4b391e");
      rimGrad.addColorStop(0.24, "#a68852");
      rimGrad.addColorStop(0.45, "#f3e2b7");
      rimGrad.addColorStop(0.64, "#bc9d62");
      rimGrad.addColorStop(0.84, "#6f5730");
      rimGrad.addColorStop(1, "#2f2412");
    } else {
      rimGrad.addColorStop(0, "#3d4249");
      rimGrad.addColorStop(0.24, "#949ca6");
      rimGrad.addColorStop(0.45, "#f2eee6");
      rimGrad.addColorStop(0.64, "#99a1ab");
      rimGrad.addColorStop(0.84, "#575d66");
      rimGrad.addColorStop(1, "#25292e");
    }
    const slices = 12;
    ctx.fillStyle = rimGrad;
    for (let i = 0; i <= slices; i++) {
      const sx = lerp(xFar, xNear, i / slices);
      ctx.beginPath();
      ctx.ellipse(sx, 0, discR * scaleX, discR * 0.996, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Visible face (engraved front portrait or recessed "Milo" reverse)
  ctx.save();
  ctx.translate(xNear, 0);
  ctx.scale(scaleX, 1);

  if (!showingBack) {
    drawMetalPair(
      ctx,
      steelFront,
      brassFront,
      -drawSize * 0.5,
      -drawSize * 0.547,
      drawSize,
      drawSize,
      metalBlend
    );
  } else {
    drawMetalPair(
      ctx,
      steelBack,
      brassBack,
      -drawSize * 0.5,
      -drawSize * 0.549,
      drawSize,
      drawSize,
      metalBlend
    );
  }

  const totalSheen = Math.min(0.42, sheenIntensity + absSin * 0.22);
  if (totalSheen > 0.01) {
    drawDiscSheen(ctx, 0, 0, discR, totalSheen, sheenPos);
  }

  ctx.restore();
  ctx.restore();
}

interface CutoutPieceOptions {
  steelImg: HTMLImageElement;
  brassImg: HTMLImageElement;
  metalBlend: number;
  cx: number;
  cy: number;
  size: number;
  rotation: number;
  elevation: number;
  alpha: number;
  discNormX: number;
  discNormY: number;
  discNormR: number;
  sheenIntensity: number;
  sheenPos: number;
  shadowOval?: { rx: number; ry: number; offsetY: number };
}

/**
 * Draws a photographed studio piece cutout (Keychain, Necklace, or Bracelet)
 * with realistic warm daylight contact shadow on suede, smooth Steel <-> Brass
 * crossfade, and directional catchlight across its engraved medallion face.
 */
function drawStudioPiece(
  ctx: CanvasRenderingContext2D,
  opts: CutoutPieceOptions
) {
  const {
    steelImg,
    brassImg,
    metalBlend,
    cx,
    cy,
    size,
    rotation,
    elevation,
    alpha,
    discNormX,
    discNormY,
    discNormR,
    sheenIntensity,
    sheenPos,
    shadowOval,
  } = opts;
  if (alpha <= 0.004) return;

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(cx, cy);
  ctx.rotate(rotation);

  // Soft warm daylight contact shadow anchored beneath the piece mass
  const discX = (discNormX - 0.5) * size;
  const discY = (discNormY - 0.5) * size;
  const discR = discNormR * size;

  ctx.save();
  const shShiftX = size * (0.016 + elevation * 0.022);
  const shShiftY = size * (0.024 + elevation * 0.032);
  if (shadowOval) {
    ctx.translate(shShiftX, shadowOval.offsetY * size + shShiftY);
    ctx.scale(shadowOval.rx, shadowOval.ry);
    const sg = ctx.createRadialGradient(0, 0, 0.2, 0, 0, size * 0.45);
    sg.addColorStop(0, `rgba(43, 34, 24, ${0.26 - elevation * 0.06})`);
    sg.addColorStop(0.65, `rgba(43, 34, 24, ${0.1 - elevation * 0.02})`);
    sg.addColorStop(1, "rgba(43, 34, 24, 0)");
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.arc(0, 0, size * 0.45, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Crisp localized shadow directly under the solid engraved disc
  ctx.save();
  ctx.translate(
    discX + discR * (0.1 + elevation * 0.14),
    discY + discR * (0.15 + elevation * 0.2)
  );
  const dg = ctx.createRadialGradient(0, 0, discR * 0.3, 0, 0, discR * 1.28);
  dg.addColorStop(0, `rgba(43, 34, 24, ${0.36 - elevation * 0.08})`);
  dg.addColorStop(0.68, `rgba(43, 34, 24, ${0.14 - elevation * 0.03})`);
  dg.addColorStop(1, "rgba(43, 34, 24, 0)");
  ctx.fillStyle = dg;
  ctx.beginPath();
  ctx.arc(0, 0, discR * 1.28, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Draw crisp steel/brass studio cutout
  drawMetalPair(
    ctx,
    steelImg,
    brassImg,
    -size * 0.5,
    -size * 0.5,
    size,
    size,
    metalBlend
  );

  // Calibrated directional catchlight across the engraved medallion
  if (sheenIntensity > 0.008) {
    drawDiscSheen(ctx, discX, discY, discR, sheenIntensity, sheenPos);
  }

  ctx.restore();
}

export function Hero() {
  const t = useTranslations("hero");
  const showcase = useOptionalAtelierShowcase();

  const [localMetal, setLocalMetal] = useState<MetalKey>("steel");
  const selectedMetal: MetalKey = showcase ? showcase.metal : localMetal;

  const [activeIndex, setActiveIndex] = useState<number>(0);
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const [showReverse, setShowReverse] = useState<boolean>(false);
  const [isExiting, setIsExiting] = useState<boolean>(false);
  const [canvasReady, setCanvasReady] = useState<boolean>(false);

  const runwayRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const headlineRef = useRef<HTMLHeadingElement>(null);
  const pinRefs = useRef<(HTMLButtonElement | null)[]>([null, null, null, null]);

  // Demand-driven 60fps animation refs (zero React re-renders per scroll frame)
  const scrollTargetRef = useRef<number>(0);
  const scrollCurrentRef = useRef<number>(0);
  const scrollPieceIndexRef = useRef<number>(0);
  const hoverIndexRef = useRef<number | null>(null);
  const lockedIndexRef = useRef<number | null>(null);
  const lockedScrollYRef = useRef<number>(0);

  const focusWeightsRef = useRef<[number, number, number, number]>([1, 0, 0, 0]);
  const pieceSheenRef = useRef<[number, number, number, number]>([0, 0, 0, 0]);

  const metalRef = useRef<MetalKey>("steel");
  const targetMetalBlendRef = useRef<number>(0);
  const currentMetalBlendRef = useRef<number>(0);
  const metalSheenRef = useRef<number>(0);

  const reverseTargetRef = useRef<number>(0);
  const reverseCurrentRef = useRef<number>(0);

  const wakeLoopRef = useRef<() => void>(() => {});
  const imgsRef = useRef<{
    tray: HTMLImageElement | null;
    portraitSuede: HTMLCanvasElement | null;
    collarStrapSteel: HTMLImageElement | null;
    collarStrapBrass: HTMLImageElement | null;
    medallionSteel: HTMLImageElement | null;
    medallionBrass: HTMLImageElement | null;
    medallionBlank: HTMLImageElement | null;
    reverseSteel: HTMLCanvasElement | HTMLImageElement | null;
    reverseBrass: HTMLCanvasElement | HTMLImageElement | null;
    keychainSteel: HTMLImageElement | null;
    keychainBrass: HTMLImageElement | null;
    necklaceSteel: HTMLImageElement | null;
    necklaceBrass: HTMLImageElement | null;
    braceletSteel: HTMLImageElement | null;
    braceletBrass: HTMLImageElement | null;
  }>({
    tray: null,
    portraitSuede: null,
    collarStrapSteel: null,
    collarStrapBrass: null,
    medallionSteel: null,
    medallionBrass: null,
    medallionBlank: null,
    reverseSteel: null,
    reverseBrass: null,
    keychainSteel: null,
    keychainBrass: null,
    necklaceSteel: null,
    necklaceBrass: null,
    braceletSteel: null,
    braceletBrass: null,
  });

  // Sync shared showcase active slug whenever activeIndex changes
  useEffect(() => {
    const piece = PIECES[activeIndex] ?? PIECES[0];
    showcase?.setActiveSlug(piece.slug);
  }, [activeIndex, showcase]);

  // Sync metal finish across canvas and context
  useEffect(() => {
    metalRef.current = selectedMetal;
    targetMetalBlendRef.current = selectedMetal === "brass" ? 1 : 0;
    wakeLoopRef.current();
  }, [selectedMetal]);

  // Sync manual reverse-engraving inspection toggle for Collar Tag
  useEffect(() => {
    reverseTargetRef.current = showReverse && activeIndex === 0 ? 1 : 0;
    wakeLoopRef.current();
  }, [showReverse, activeIndex]);

  const handleMetalChange = useCallback(
    (nextMetal: MetalKey) => {
      if (nextMetal !== metalRef.current) {
        metalSheenRef.current = 1;
      }
      if (showcase) {
        showcase.setMetal(nextMetal);
      } else {
        setLocalMetal(nextMetal);
      }
      wakeLoopRef.current();
    },
    [showcase]
  );

  // Immediately highlight piece on pin or rail hover (zero scroll jump)
  const handlePieceHover = useCallback((idx: number | null) => {
    hoverIndexRef.current = idx;
    setHoveredIndex(idx);
    if (idx !== null) {
      pieceSheenRef.current[idx] = 0.9;
      setActiveIndex(idx);
    } else {
      const fallback = lockedIndexRef.current ?? scrollPieceIndexRef.current;
      setActiveIndex(fallback);
    }
    wakeLoopRef.current();
  }, []);

  // Select piece on pin or rail click: smoothly glide stage focus & progress
  // without yanking the browser scrollbar out from under the sticky viewport.
  const handlePieceSelect = useCallback((idx: number) => {
    const piece = PIECES[idx] ?? PIECES[0];
    lockedIndexRef.current = idx;
    hoverIndexRef.current = null;
    setHoveredIndex(null);
    setActiveIndex(idx);
    if (idx !== 0) setShowReverse(false);
    pieceSheenRef.current[idx] = 1;
    lockedScrollYRef.current =
      typeof window !== "undefined" ? window.scrollY : 0;
    scrollTargetRef.current = piece.scrollStop;
    wakeLoopRef.current();
  }, []);

  const handleRailKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
      let nextIndex = -1;
      if (e.key === "ArrowDown" || e.key === "ArrowRight") {
        nextIndex = (index + 1) % PIECES.length;
      } else if (e.key === "ArrowUp" || e.key === "ArrowLeft") {
        nextIndex = (index - 1 + PIECES.length) % PIECES.length;
      } else if (e.key === "Home") {
        nextIndex = 0;
      } else if (e.key === "End") {
        nextIndex = PIECES.length - 1;
      }
      if (nextIndex === -1) return;
      e.preventDefault();
      handlePieceSelect(nextIndex);
      const tablist = e.currentTarget.closest('[role="tablist"]');
      const buttons =
        tablist?.querySelectorAll<HTMLButtonElement>('[role="tab"]');
      buttons?.[nextIndex]?.focus();
    },
    [handlePieceSelect]
  );

  // Sync window scroll inside the pinned runway -> target progress [0..1]
  useEffect(() => {
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;

    function handleScroll() {
      const el = runwayRef.current;
      const stageEl = stageRef.current;
      if (!el || !stageEl) return;

      const rect = el.getBoundingClientRect();
      const stickyTop = 56;
      const totalTravel = Math.max(1, el.offsetHeight - stageEl.offsetHeight);
      const scrolled = stickyTop - rect.top;
      const s = clamp01(scrolled / totalTravel);

      // Release manual click lock once the visitor scrolls deliberately.
      if (
        lockedIndexRef.current !== null &&
        Math.abs(window.scrollY - lockedScrollYRef.current) > 36
      ) {
        lockedIndexRef.current = null;
      }

      if (lockedIndexRef.current !== null) return;

      if (Math.abs(s - scrollTargetRef.current) > 0.0001) {
        scrollTargetRef.current = s;
        wakeLoopRef.current();
      }
    }

    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Preload all studio assets and run the demand-driven 60fps canvas + pin-tracking loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let cancelled = false;
    let layersLoaded = false;
    let rafId = 0;
    let lastReportedIndex = 0;
    let lastReportedExiting = false;
    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    function syncCanvasSize(): number {
      if (!canvas) return 1;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(1, Math.round(canvas.clientWidth * dpr));
      const h = Math.max(1, Math.round(canvas.clientHeight * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      return dpr;
    }

    function paintCurrentFrame(): boolean {
      if (!canvas || !ctx || !layersLoaded) return false;
      const dpr = syncCanvasSize();
      const imgs = imgsRef.current;
      if (
        !imgs.tray ||
        !imgs.collarStrapSteel ||
        !imgs.collarStrapBrass ||
        !imgs.medallionSteel ||
        !imgs.medallionBrass ||
        !imgs.reverseSteel ||
        !imgs.reverseBrass ||
        !imgs.keychainSteel ||
        !imgs.keychainBrass ||
        !imgs.necklaceSteel ||
        !imgs.necklaceBrass ||
        !imgs.braceletSteel ||
        !imgs.braceletBrass
      ) {
        return false;
      }

      let animating = false;

      // 1) Damped scroll progress [0..1] (smooth exponential ease-out, zero bounce)
      const sTarget = scrollTargetRef.current;
      if (reduced) {
        scrollCurrentRef.current = sTarget;
      } else {
        const sDelta = sTarget - scrollCurrentRef.current;
        if (Math.abs(sDelta) < 0.0003) {
          scrollCurrentRef.current = sTarget;
        } else {
          scrollCurrentRef.current += sDelta * 0.095;
          animating = true;
        }
      }
      const s = scrollCurrentRef.current;

      // 2) Smooth Steel <-> Brass blend + specular catchlight decay
      const mTarget = targetMetalBlendRef.current;
      if (reduced) {
        currentMetalBlendRef.current = mTarget;
        metalSheenRef.current = 0;
      } else {
        const mDelta = mTarget - currentMetalBlendRef.current;
        if (Math.abs(mDelta) < 0.002) {
          currentMetalBlendRef.current = mTarget;
        } else {
          currentMetalBlendRef.current += mDelta * 0.13;
          animating = true;
        }
        if (metalSheenRef.current > 0.01) {
          metalSheenRef.current *= 0.89;
          animating = true;
        } else {
          metalSheenRef.current = 0;
        }
      }
      const metalBlend = currentMetalBlendRef.current;

      // 3) Smooth manual reverse flip interpolation for Collar Tag
      const rTarget = reverseTargetRef.current;
      if (reduced) {
        reverseCurrentRef.current = rTarget;
      } else {
        const rDelta = rTarget - reverseCurrentRef.current;
        if (Math.abs(rDelta) < 0.002) {
          reverseCurrentRef.current = rTarget;
        } else {
          reverseCurrentRef.current += rDelta * 0.155;
          animating = true;
        }
      }

      // 4) Determine active piece index from scroll beats (0..0.84) & exit (0.84..1.0)
      const scrollIdx =
        s < 0.23 ? 0 : s < 0.46 ? 1 : s < 0.68 ? 2 : 3;
      scrollPieceIndexRef.current = scrollIdx;

      const exitRaw = reduced ? 0 : smoothstep(0.84, 1.0, s);
      const exitEase = easeOutCubic(exitRaw);

      const effectiveFocusIdx =
        hoverIndexRef.current ?? lockedIndexRef.current ?? scrollIdx;

      if (
        hoverIndexRef.current === null &&
        lockedIndexRef.current === null &&
        effectiveFocusIdx !== lastReportedIndex
      ) {
        lastReportedIndex = effectiveFocusIdx;
        setActiveIndex(effectiveFocusIdx);
      } else if (effectiveFocusIdx !== lastReportedIndex) {
        lastReportedIndex = effectiveFocusIdx;
      }

      const exitingNow = exitRaw > 0.55;
      if (exitingNow !== lastReportedExiting) {
        lastReportedExiting = exitingNow;
        setIsExiting(exitingNow);
      }

      // 5) Smooth per-piece focus weights & hover catchlights
      const fw = focusWeightsRef.current;
      const ps = pieceSheenRef.current;
      for (let i = 0; i < 4; i++) {
        const wTarget = exitRaw > 0.35 ? 0 : i === effectiveFocusIdx ? 1 : 0;
        if (reduced) {
          fw[i] = wTarget;
          ps[i] = 0;
        } else {
          const wd = wTarget - fw[i];
          if (Math.abs(wd) < 0.002) {
            fw[i] = wTarget;
          } else {
            fw[i] += wd * 0.12;
            animating = true;
          }
          if (ps[i] > 0.01) {
            ps[i] *= 0.9;
            animating = true;
          } else {
            ps[i] = 0;
          }
        }
      }

      // Update CSS custom properties on StickyStage directly (zero React churn)
      if (stageRef.current) {
        const railP = clamp01(s / 0.82);
        stageRef.current.style.setProperty("--p", railP.toFixed(4));
        stageRef.current.style.setProperty("--exit", exitRaw.toFixed(4));
      }

      const cw = canvas.width;
      const ch = canvas.height;
      const canvasAspect = cw / ch;
      const isPortrait = canvasAspect < 0.92;
      ctx.clearRect(0, 0, cw, ch);

      // Cover coordinates for atelier-tray-clean.jpg on desktop
      const imgAspect = imgs.tray.naturalWidth / imgs.tray.naturalHeight;
      let coverW = cw;
      let coverH = ch;
      let ox = 0;
      let oy = 0;
      if (canvasAspect > imgAspect) {
        coverW = cw;
        coverH = cw / imgAspect;
        oy = (ch - coverH) * 0.5;
      } else {
        coverH = ch;
        coverW = ch * imgAspect;
        ox = (cw - coverW) * 0.5;
      }

      // Subtle, deliberate horology camera zoom on scroll (suppressed while hovering pins
      // so pins never slide out from under the cursor)
      const scrollCameraZoom = reduced
        ? 1
        : 1 + smoothstep(0.0, 0.82, s) * 0.028 * (1 - exitEase);

      ctx.save();
      ctx.translate(cw * 0.5, ch * 0.5);
      ctx.scale(scrollCameraZoom, scrollCameraZoom);
      ctx.translate(-cw * 0.5, -ch * 0.5);

      // Draw sunlit parchment & oatmeal suede presentation tray
      if (isPortrait) {
        ctx.fillStyle = "#e6dccb";
        ctx.fillRect(0, 0, cw, ch);
        if (imgs.portraitSuede) {
          ctx.save();
          ctx.globalAlpha = 0.96;
          const tileH = Math.ceil(
            cw * (imgs.portraitSuede.height / imgs.portraitSuede.width)
          );
          ctx.drawImage(imgs.portraitSuede, 0, 0, cw, tileH);
          if (tileH < ch) {
            ctx.save();
            ctx.translate(0, tileH * 2);
            ctx.scale(1, -1);
            ctx.drawImage(imgs.portraitSuede, 0, 0, cw, tileH);
            ctx.restore();
          }
          ctx.restore();
        }
        const vig = ctx.createRadialGradient(
          cw * 0.5,
          ch * 0.44,
          Math.min(cw, ch) * 0.14,
          cw * 0.5,
          ch * 0.44,
          Math.max(cw, ch) * 0.78
        );
        vig.addColorStop(0, "rgba(255, 251, 243, 0.18)");
        vig.addColorStop(0.62, "rgba(196, 178, 152, 0.08)");
        vig.addColorStop(1, "rgba(138, 118, 92, 0.24)");
        ctx.fillStyle = vig;
        ctx.fillRect(0, 0, cw, ch);
      } else {
        ctx.drawImage(imgs.tray, ox, oy, coverW, coverH);
      }

      // Soft warm parchment wash rising during exit transition into #shop
      if (exitEase > 0.005) {
        ctx.save();
        ctx.fillStyle = `rgba(247, 243, 236, ${(exitEase * 0.96).toFixed(3)})`;
        ctx.fillRect(0, 0, cw, ch);
        ctx.restore();
      }

      // ================================================================
      // COMPUTE LIVE POSITIONS FOR ALL 4 EMBEDDED PRODUCT PIECES
      // ================================================================
      const unit = isPortrait ? Math.min(cw, ch * 0.68) : coverH;
      const toScreen = (x: number, y: number) => ({
        x: cw * 0.5 + (x - cw * 0.5) * scrollCameraZoom,
        y: ch * 0.5 + (y - ch * 0.5) * scrollCameraZoom,
      });

      // --- 01 COLLAR TAG (Focal centerpiece seated cleanly inside the sunlit suede well) ---
      const collarRestX = isPortrait ? cw * 0.305 : ox + coverW * 0.352;
      const collarRestY = isPortrait ? ch * 0.415 : oy + coverH * 0.525;
      const collarExitX = isPortrait ? cw * 0.16 : cw * 0.165;
      const collarExitY = isPortrait ? ch * 0.64 : ch * 0.585;
      const collarCx = lerp(collarRestX, collarExitX, exitEase);
      const collarCy =
        lerp(collarRestY, collarExitY, exitEase) -
        (reduced ? 0 : fw[0] * unit * 0.01);
      const collarTagSize =
        unit *
        lerp(isPortrait ? 0.32 : 0.328, isPortrait ? 0.21 : 0.248, exitEase) *
        (reduced ? 1 : 1 + fw[0] * 0.05);
      const collarDiscR = collarTagSize * 0.3635;

      // Collar Tag 3D coin turn: gentle weighted 360° turn across Beat 01 scroll
      // settling face-forward (2π) before Beat 02, OR 180° flip on manual toggle.
      const beat1TurnRaw = clamp01((s - 0.03) / 0.18);
      const beat1Turn = smoothstep(0, 1, beat1TurnRaw);
      const scrollCollarYaw = reduced
        ? 0
        : (beat1Turn + 0.05 * Math.sin(beat1Turn * Math.PI * 2)) * Math.PI * 2;
      const manualCollarYaw = reverseCurrentRef.current * Math.PI;
      const collarYaw =
        manualCollarYaw > 0.01 ? manualCollarYaw : scrollCollarYaw;
      const collarRoll = reduced ? 0 : -0.04 * Math.sin(collarYaw);

      // --- 02 KEYCHAIN ---
      const keyRestX = isPortrait ? cw * 0.725 : ox + coverW * 0.548;
      const keyRestY = isPortrait ? ch * 0.355 : oy + coverH * 0.405;
      const keyExitX = isPortrait ? cw * 0.385 : cw * 0.385;
      const keyExitY = isPortrait ? ch * 0.59 : ch * 0.535;
      const keyCx = lerp(keyRestX, keyExitX, exitEase);
      const keyCy =
        lerp(keyRestY, keyExitY, exitEase) -
        (reduced ? 0 : fw[1] * unit * 0.014);
      const keySize =
        unit *
        lerp(isPortrait ? 0.39 : 0.41, isPortrait ? 0.28 : 0.33, exitEase) *
        (reduced ? 1 : 1 + fw[1] * 0.08);
      const keyDiscCx = keyCx + (0.503 - 0.5) * keySize;
      const keyDiscCy = keyCy + (0.76 - 0.5) * keySize;
      const keyDiscR = 0.189 * keySize;

      // --- 03 NECKLACE ---
      const neckRestX = isPortrait ? cw * 0.73 : ox + coverW * 0.715;
      const neckRestY = isPortrait ? ch * 0.57 : oy + coverH * 0.448;
      const neckExitX = isPortrait ? cw * 0.61 : cw * 0.595;
      const neckExitY = isPortrait ? ch * 0.59 : ch * 0.525;
      const neckCx = lerp(neckRestX, neckExitX, exitEase);
      const neckCy =
        lerp(neckRestY, neckExitY, exitEase) -
        (reduced ? 0 : fw[2] * unit * 0.014);
      const neckSize =
        unit *
        lerp(isPortrait ? 0.42 : 0.44, isPortrait ? 0.3 : 0.34, exitEase) *
        (reduced ? 1 : 1 + fw[2] * 0.085);
      const neckDiscCx = neckCx;
      const neckDiscCy = neckCy + (0.836 - 0.5) * neckSize;
      const neckDiscR = 0.12 * neckSize;

      // --- 04 BRACELET ---
      const braceRestX = isPortrait ? cw * 0.305 : ox + coverW * 0.562;
      const braceRestY = isPortrait ? ch * 0.6 : oy + coverH * 0.695;
      const braceExitX = isPortrait ? cw * 0.835 : cw * 0.825;
      const braceExitY = isPortrait ? ch * 0.63 : ch * 0.595;
      const braceCx = lerp(braceRestX, braceExitX, exitEase);
      const braceCy =
        lerp(braceRestY, braceExitY, exitEase) -
        (reduced ? 0 : fw[3] * unit * 0.013);
      const braceSize =
        unit *
        lerp(isPortrait ? 0.39 : 0.4, isPortrait ? 0.27 : 0.305, exitEase) *
        (reduced ? 1 : 1 + fw[3] * 0.085);
      const braceDiscCx = braceCx + (0.504 - 0.5) * braceSize;
      const braceDiscCy = braceCy + (0.648 - 0.5) * braceSize;
      const braceDiscR = 0.128 * braceSize;

      // Paint active piece LAST so its elevation & specular ring sit cleanly on top
      const drawOrder = [0, 1, 2, 3].sort((a, b) => fw[a] - fw[b]);
      const globalSheen = metalSheenRef.current;
      const activeRim: RimTone = metalRef.current === "brass" ? "brass" : "steel";

      for (const idx of drawOrder) {
        const wFocus = fw[idx];
        const pieceAlpha =
          exitEase > 0.01
            ? lerp(0.92 + wFocus * 0.08, 0.96, exitEase)
            : 0.84 + wFocus * 0.16;
        const localSheen = Math.min(0.36, globalSheen * 0.28 + ps[idx] * 0.24);
        const sheenPos =
          globalSheen > 0.05
            ? (1 - globalSheen) * 2 - 1
            : (1 - ps[idx]) * 1.8 - 0.9;

        if (idx === 0) {
          // 01 Collar Tag: warm ambient suede pool + focus halo + leather collar strap + 3D engraved tag
          drawWarmAmbientPool(
            ctx,
            collarCx,
            collarCy,
            collarDiscR * 2.15,
            (0.08 + wFocus * 0.12) * (1 - exitEase * 0.6),
            0.45 + metalBlend * 0.55
          );
          drawFocusHalo(
            ctx,
            collarCx,
            collarCy,
            collarDiscR,
            wFocus * (1 - exitEase),
            s * 0.4
          );

          // Leather collar strap & brushed metal D-ring / split-ring holding the tag
          const strapSize = collarTagSize * 1.32;
          const strapCx = collarCx;
          const strapCy = collarCy - collarTagSize * 0.59;

          ctx.save();
          ctx.globalAlpha = pieceAlpha;
          // Soft daylight shadow beneath leather collar strap
          ctx.save();
          ctx.translate(strapCx + strapSize * 0.012, strapCy + strapSize * 0.02);
          ctx.scale(1.65, 0.42);
          const strapSh = ctx.createRadialGradient(
            0,
            0,
            strapSize * 0.08,
            0,
            0,
            strapSize * 0.34
          );
          strapSh.addColorStop(0, "rgba(43, 34, 24, 0.24)");
          strapSh.addColorStop(0.7, "rgba(43, 34, 24, 0.08)");
          strapSh.addColorStop(1, "rgba(43, 34, 24, 0)");
          ctx.fillStyle = strapSh;
          ctx.beginPath();
          ctx.arc(0, 0, strapSize * 0.34, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();

          drawMetalPair(
            ctx,
            imgs.collarStrapSteel,
            imgs.collarStrapBrass,
            strapCx - strapSize * 0.5,
            strapCy - strapSize * 0.5,
            strapSize,
            strapSize,
            metalBlend
          );
          ctx.restore();

          // 3D Solid-Metal Collar Tag medallion clipped into the split-ring
          drawCollarMedallion3D(ctx, {
            steelFront: imgs.medallionSteel,
            brassFront: imgs.medallionBrass,
            steelBack: imgs.reverseSteel,
            brassBack: imgs.reverseBrass,
            metalBlend,
            cx: collarCx,
            cy: collarCy,
            drawSize: collarTagSize,
            rollRad: collarRoll,
            yawRad: collarYaw,
            elevation: reduced ? 0 : wFocus * 0.45 + Math.abs(Math.sin(collarYaw)) * 0.35,
            rimTone: activeRim,
            sheenIntensity: localSheen,
            sheenPos:
              Math.abs(Math.sin(collarYaw)) > 0.08
                ? Math.sin(collarYaw) * 0.85
                : sheenPos,
            alpha: pieceAlpha,
          });
        } else if (idx === 1) {
          // 02 Keychain
          drawWarmAmbientPool(
            ctx,
            keyDiscCx,
            keyDiscCy,
            keyDiscR * 2.2,
            (0.05 + wFocus * 0.13) * (1 - exitEase * 0.6),
            0.45 + metalBlend * 0.55
          );
          drawFocusHalo(
            ctx,
            keyDiscCx,
            keyDiscCy,
            keyDiscR,
            wFocus * (1 - exitEase),
            s * 0.5 + 0.6
          );
          drawStudioPiece(ctx, {
            steelImg: imgs.keychainSteel,
            brassImg: imgs.keychainBrass,
            metalBlend,
            cx: keyCx,
            cy: keyCy,
            size: keySize,
            rotation: lerp(-0.04, 0, exitEase),
            elevation: reduced ? 0 : wFocus * 0.65,
            alpha: pieceAlpha,
            discNormX: 0.503,
            discNormY: 0.76,
            discNormR: 0.189,
            sheenIntensity: localSheen,
            sheenPos,
            shadowOval: { rx: 0.44, ry: 0.92, offsetY: -0.02 },
          });
        } else if (idx === 2) {
          // 03 Necklace
          drawWarmAmbientPool(
            ctx,
            neckDiscCx,
            neckDiscCy,
            neckDiscR * 2.4,
            (0.05 + wFocus * 0.14) * (1 - exitEase * 0.6),
            0.45 + metalBlend * 0.55
          );
          drawFocusHalo(
            ctx,
            neckDiscCx,
            neckDiscCy,
            neckDiscR,
            wFocus * (1 - exitEase),
            s * 0.5 + 1.2
          );
          drawStudioPiece(ctx, {
            steelImg: imgs.necklaceSteel,
            brassImg: imgs.necklaceBrass,
            metalBlend,
            cx: neckCx,
            cy: neckCy,
            size: neckSize,
            rotation: lerp(0.03, 0, exitEase),
            elevation: reduced ? 0 : wFocus * 0.65,
            alpha: pieceAlpha,
            discNormX: 0.5,
            discNormY: 0.836,
            discNormR: 0.12,
            sheenIntensity: localSheen,
            sheenPos,
            shadowOval: { rx: 0.42, ry: 0.9, offsetY: -0.05 },
          });
        } else {
          // 04 Bracelet
          drawWarmAmbientPool(
            ctx,
            braceDiscCx,
            braceDiscCy,
            braceDiscR * 2.4,
            (0.05 + wFocus * 0.14) * (1 - exitEase * 0.6),
            0.45 + metalBlend * 0.55
          );
          drawFocusHalo(
            ctx,
            braceDiscCx,
            braceDiscCy,
            braceDiscR,
            wFocus * (1 - exitEase),
            s * 0.5 + 1.8
          );
          drawStudioPiece(ctx, {
            steelImg: imgs.braceletSteel,
            brassImg: imgs.braceletBrass,
            metalBlend,
            cx: braceCx,
            cy: braceCy,
            size: braceSize,
            rotation: lerp(-0.02, 0, exitEase),
            elevation: reduced ? 0 : wFocus * 0.65,
            alpha: pieceAlpha,
            discNormX: 0.504,
            discNormY: 0.648,
            discNormR: 0.128,
            sheenIntensity: localSheen,
            sheenPos,
            shadowOval: { rx: 0.88, ry: 0.55, offsetY: -0.02 },
          });
        }
      }

      ctx.restore();

      // ================================================================
      // UPDATE LIVE ON-PIECE PIN POSITIONS (01..04) DIRECTLY ON THE RIM
      // ================================================================
      const smallPinOffset = isPortrait ? 1.32 : 1.02;
      const pinAnchors = [
        // 01 Collar Tag: anchored right on the upper-right bevel of the Collar Tag disc
        toScreen(collarCx + collarDiscR * 0.78, collarCy - collarDiscR * 0.58),
        // 02 Keychain: anchored on the upper-right rim of the Keychain fob
        toScreen(
          keyDiscCx + keyDiscR * (isPortrait ? 1.02 : 0.86),
          keyDiscCy - keyDiscR * 0.52
        ),
        // 03 Necklace: anchored on the upper-right rim of the Necklace pendant
        toScreen(
          neckDiscCx + neckDiscR * smallPinOffset,
          neckDiscCy - neckDiscR * 0.52
        ),
        // 04 Bracelet: anchored on the upper-right rim of the Bracelet charm
        toScreen(
          braceDiscCx + braceDiscR * smallPinOffset,
          braceDiscCy - braceDiscR * 0.58
        ),
      ];

      for (let i = 0; i < 4; i++) {
        const pinEl = pinRefs.current[i];
        if (!pinEl) continue;
        const cssX = pinAnchors[i].x / dpr;
        const cssY = pinAnchors[i].y / dpr;
        pinEl.style.transform = `translate3d(${cssX.toFixed(1)}px, ${cssY.toFixed(1)}px, 0) translate(-50%, -50%)`;
      }

      return animating;
    }

    function tick() {
      rafId = 0;
      if (cancelled) return;
      const stillAnimating = paintCurrentFrame();
      if (stillAnimating) {
        rafId = window.requestAnimationFrame(tick);
      }
    }

    function wakeLoop() {
      if (cancelled || !layersLoaded) return;
      if (rafId === 0) {
        rafId = window.requestAnimationFrame(tick);
      }
    }

    function handleResize() {
      if (cancelled || !layersLoaded) return;
      const stillAnimating = paintCurrentFrame();
      if (stillAnimating && rafId === 0) {
        rafId = window.requestAnimationFrame(tick);
      }
    }

    wakeLoopRef.current = wakeLoop;

    function loadDecoded(src: string): Promise<HTMLImageElement> {
      return new Promise((resolve, reject) => {
        const img = new Image();
        img.decoding = "async";
        let settled = false;
        const finalize = () => {
          if (settled) return;
          settled = true;
          if (typeof img.decode === "function") {
            img.decode().catch(() => {}).then(() => resolve(img));
          } else {
            resolve(img);
          }
        };
        img.onload = finalize;
        img.onerror = reject;
        img.src = src;
        if (img.complete && img.naturalWidth > 0) {
          finalize();
        }
      });
    }

    function resolveSerifFont(): string {
      if (headlineRef.current && typeof window !== "undefined") {
        const computed = window.getComputedStyle(headlineRef.current).fontFamily;
        if (computed) return computed;
      }
      return 'Georgia, "Times New Roman", serif';
    }

    Promise.all([
      loadDecoded("/salon/atelier-tray-clean.jpg"),
      loadDecoded("/salon/collar-strap-steel.png"),
      loadDecoded("/salon/collar-strap-brass.png"),
      loadDecoded("/salon/medallion-steel.png"),
      loadDecoded("/salon/medallion-brass.png"),
      loadDecoded("/salon/medallion-blank.png"),
      loadDecoded("/salon/piece-keychain-steel.png"),
      loadDecoded("/salon/piece-keychain-brass.png"),
      loadDecoded("/salon/piece-necklace-steel.png"),
      loadDecoded("/salon/piece-necklace-brass.png"),
      loadDecoded("/salon/piece-bracelet-steel.png"),
      loadDecoded("/salon/piece-bracelet-brass.png"),
    ])
      .then(
        ([
          tray,
          collarStrapSteel,
          collarStrapBrass,
          medallionSteel,
          medallionBrass,
          medallionBlank,
          keychainSteel,
          keychainBrass,
          necklaceSteel,
          necklaceBrass,
          braceletSteel,
          braceletBrass,
        ]) => {
          if (cancelled) return;
          const serifFont = resolveSerifFont();
          const reverseSteel = createEngravedReverseCanvas(
            medallionBlank,
            "steel",
            serifFont
          );
          const reverseBrass = createEngravedReverseCanvas(
            medallionBlank,
            "brass",
            serifFont
          );
          const portraitSuede = createPortraitSuedeCanvas(tray);

          imgsRef.current = {
            tray,
            portraitSuede,
            collarStrapSteel,
            collarStrapBrass,
            medallionSteel,
            medallionBrass,
            medallionBlank,
            reverseSteel,
            reverseBrass,
            keychainSteel,
            keychainBrass,
            necklaceSteel,
            necklaceBrass,
            braceletSteel,
            braceletBrass,
          };
          layersLoaded = true;
          const stillAnimating = paintCurrentFrame();
          setCanvasReady(true);
          if (stillAnimating) {
            wakeLoop();
          }

          if (typeof document !== "undefined" && document.fonts?.ready) {
            document.fonts.ready
              .then(() => {
                if (cancelled) return;
                const loadedSerif = resolveSerifFont();
                imgsRef.current = {
                  ...imgsRef.current,
                  reverseSteel: createEngravedReverseCanvas(
                    medallionBlank,
                    "steel",
                    loadedSerif
                  ),
                  reverseBrass: createEngravedReverseCanvas(
                    medallionBlank,
                    "brass",
                    loadedSerif
                  ),
                };
                const needsMore = paintCurrentFrame();
                if (needsMore) wakeLoop();
              })
              .catch(() => {});
          }
        }
      )
      .catch(() => {
        // FallbackTray remains cleanly visible if any layer fails to decode.
      });

    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== "undefined") {
      ro = new ResizeObserver(handleResize);
      ro.observe(canvas);
    }
    window.addEventListener("resize", handleResize);

    return () => {
      cancelled = true;
      wakeLoopRef.current = () => {};
      if (rafId !== 0) window.cancelAnimationFrame(rafId);
      ro?.disconnect();
      window.removeEventListener("resize", handleResize);
    };
  }, []);

  const displayedIndex = hoveredIndex ?? activeIndex;
  const activePiece = PIECES[displayedIndex] ?? PIECES[0];
  const metalQueryLabel =
    selectedMetal === "steel" ? "Stainless steel" : "Golden brass";
  const customizeHref = `/shop/${activePiece.slug}?metal=${encodeURIComponent(metalQueryLabel)}#upload`;

  return (
    <HeroRunway ref={runwayRef} aria-label={t("eyebrow")}>
      <StickyStage ref={stageRef}>
        <VisualLayer>
          <FallbackPicture>
            <source
              media="(max-width: 720px)"
              srcSet="/salon/seq-01-tray-stage-mobile.jpg"
            />
            <FallbackTray
              src="/salon/seq-01-tray-stage.jpg"
              alt={t("lead")}
              fetchPriority="high"
              decoding="sync"
            />
          </FallbackPicture>
          <StageCanvas
            ref={canvasRef}
            $ready={canvasReady}
            aria-hidden="true"
          />
        </VisualLayer>

        <StageEdgeVeil aria-hidden="true" />

        <HeadlineWrap>
          <Headline ref={headlineRef}>
            {t("titleLine1")}
            <br />
            {t("titleLine2")}
          </Headline>
        </HeadlineWrap>

        <PinsLayer
          role="group"
          aria-label={t("pieces.pinsAria")}
          $exiting={isExiting}
          $ready={canvasReady}
        >
          {PIECES.map((piece) => {
            const isSelected = displayedIndex === piece.index;
            const pieceName = t(`pieces.${piece.i18nKey}.name`);
            return (
              <PinButton
                key={piece.slug}
                ref={(node) => {
                  pinRefs.current[piece.index] = node;
                }}
                type="button"
                $active={isSelected}
                $exiting={isExiting}
                aria-pressed={isSelected}
                aria-label={`${piece.num} ${pieceName} — $${piece.price}`}
                data-pin={piece.num}
                onMouseEnter={() => handlePieceHover(piece.index)}
                onMouseLeave={() => handlePieceHover(null)}
                onFocus={() => handlePieceHover(piece.index)}
                onBlur={() => handlePieceHover(null)}
                onClick={() => handlePieceSelect(piece.index)}
              >
                <PinRing $active={isSelected} data-pin-ring aria-hidden="true" />
                <PinDisc $active={isSelected} data-pin-disc>
                  {piece.num}
                </PinDisc>
                <PinTooltip
                  $alignLeft={piece.index === 2}
                  data-pin-tip
                  aria-hidden="true"
                >
                  <span>{pieceName}</span>
                  <PinTipPrice>${piece.price}</PinTipPrice>
                </PinTooltip>
              </PinButton>
            );
          })}
        </PinsLayer>

        <SelectorRail
          role="tablist"
          aria-label={t("pieces.railAria")}
          $exiting={isExiting}
        >
          <RailProgress aria-hidden="true" />
          {PIECES.map((piece) => {
            const isSelected = displayedIndex === piece.index;
            return (
              <RailBtn
                key={piece.slug}
                type="button"
                role="tab"
                aria-selected={isSelected}
                tabIndex={isSelected ? 0 : -1}
                $active={isSelected}
                onMouseEnter={() => handlePieceHover(piece.index)}
                onMouseLeave={() => handlePieceHover(null)}
                onClick={() => handlePieceSelect(piece.index)}
                onKeyDown={(e) => handleRailKeyDown(e, piece.index)}
              >
                <RailMeta>
                  <RailNum $active={isSelected}>{piece.num}</RailNum>
                  <RailPrice>${piece.price}</RailPrice>
                </RailMeta>
                <RailLabel $active={isSelected}>
                  {t(`pieces.${piece.i18nKey}.short`)}
                </RailLabel>
              </RailBtn>
            );
          })}
        </SelectorRail>

        <InfoCard aria-live="polite" $exiting={isExiting}>
          <CardTop>
            <CardTitleGroup>
              <CardNum>{activePiece.num}</CardNum>
              <CardTitle>{t(`pieces.${activePiece.i18nKey}.name`)}</CardTitle>
            </CardTitleGroup>
            <CardPriceWrap>
              {activePiece.index === 0 && (
                <FlipToggle
                  type="button"
                  $active={showReverse}
                  aria-pressed={showReverse}
                  onClick={() => setShowReverse((prev) => !prev)}
                >
                  {showReverse ? t("pieces.flipFront") : t("pieces.flipReverse")}
                </FlipToggle>
              )}
              <CardPrice>${activePiece.price}</CardPrice>
            </CardPriceWrap>
          </CardTop>

          <CardSpec>{t(`pieces.${activePiece.i18nKey}.spec`)}</CardSpec>

          <CardDivider aria-hidden="true" />

          <CardActions>
            <MetalToggle role="group" aria-label={t("dock.metalAria")}>
              <MetalBtn
                type="button"
                $active={selectedMetal === "steel"}
                aria-pressed={selectedMetal === "steel"}
                onClick={() => handleMetalChange("steel")}
              >
                <SwatchDot $metal="steel" aria-hidden="true" />
                <span>{t("dock.steel")}</span>
              </MetalBtn>
              <MetalBtn
                type="button"
                $active={selectedMetal === "brass"}
                aria-pressed={selectedMetal === "brass"}
                onClick={() => handleMetalChange("brass")}
              >
                <SwatchDot $metal="brass" aria-hidden="true" />
                <span>{t("dock.brass")}</span>
              </MetalBtn>
            </MetalToggle>

            <CustomizeCta href={customizeHref}>
              <span>{t("pieces.customize")}</span>
              <ArrowRightIcon size={13} />
            </CustomizeCta>
          </CardActions>
        </InfoCard>

        <ScrollCue href="#shop" $exiting={isExiting}>
          <span>{t("scrollHint")}</span>
          <ArrowDownIcon size={12} />
        </ScrollCue>
      </StickyStage>
    </HeroRunway>
  );
}
