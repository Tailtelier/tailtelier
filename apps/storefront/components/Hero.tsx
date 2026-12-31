"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { keyframes } from "@emotion/react";
import styled from "@emotion/styled";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { useCart } from "@/components/hooks/useCart";
import {
  ArrowDownIcon,
  ArrowRightIcon,
  ChevronDownIcon,
} from "@/components/ui/Icons";
import { salon } from "./salonTokens";

type StageKey = "photo" | "proof" | "engraving" | "heirloom";
type MetalKey = "steel" | "brass";
type RimTone = "steel" | "brass" | "split";

const STAGES: { key: StageKey; progress: number }[] = [
  { key: "photo", progress: 0 },
  { key: "proof", progress: 0.34 },
  { key: "engraving", progress: 0.67 },
  { key: "heirloom", progress: 1 },
];

const KEEPSAKES = [
  { slug: "collar-tags", shortKey: "tagsShort", price: 49 },
  { slug: "keychains", shortKey: "keychainsShort", price: 44 },
  { slug: "necklaces", shortKey: "necklacesShort", price: 69 },
  { slug: "bracelets", shortKey: "braceletsShort", price: 59 },
] as const;

const tablet = "@media (max-width: 1160px)";
const mobile = "@media (max-width: 720px)";

// Sticky scroll runway driving continuous 60fps canvas interpolation across an
// unhurried horological scrub on both desktop and full-screen mobile.
const HeroRunway = styled.section`
  position: relative;
  height: calc(clamp(600px, calc(100svh - 56px), 980px) + 1900px);
  background: ${salon.bg};

  ${mobile} {
    height: calc(calc(100svh - 56px) + 1650px);
  }

  @media (prefers-reduced-motion: reduce) {
    height: auto;
  }
`;

const StickyStage = styled.div`
  position: sticky;
  top: 56px;
  height: clamp(600px, calc(100svh - 56px), 980px);
  width: 100%;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  background: ${salon.bg};

  ${mobile} {
    height: calc(100svh - 56px);
    min-height: 520px;
    max-height: none;
    justify-content: flex-end;
  }

  @media (prefers-reduced-motion: reduce) {
    position: relative;
    top: 0;
    height: clamp(600px, calc(100svh - 56px), 900px);
    min-height: 540px;
    max-height: none;

    ${mobile} {
      height: calc(100svh - 56px);
      min-height: 540px;
    }
  }
`;

const VisualLayer = styled.div`
  position: absolute;
  inset: 0 0 40px 0;
  overflow: hidden;
  background: ${salon.bg};
  isolation: isolate;
  transform: translateZ(0);

  ${mobile} {
    inset: 0;
  }
`;

const FallbackPicture = styled.picture`
  position: absolute;
  inset: 0;
  display: block;
  width: 100%;
  height: 100%;
  pointer-events: none;
`;

const FallbackPlate = styled.img`
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center 46%;
  display: block;
  user-select: none;
  pointer-events: none;

  ${mobile} {
    object-position: center center;
  }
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

// Soft lower-edge warm parchment veil ensuring AAA contrast beneath the deep
// espresso headline and frosted alabaster dock while keeping the central sunlit
// suede tray and solid-metal medallions completely unobstructed.
const BottomScrim = styled.div`
  position: absolute;
  inset: 0 0 40px 0;
  pointer-events: none;
  background: linear-gradient(
    180deg,
    rgba(247, 243, 236, 0.08) 0%,
    rgba(247, 243, 236, 0) 20%,
    rgba(247, 243, 236, 0) 56%,
    rgba(247, 243, 236, 0.8) 83%,
    rgba(247, 243, 236, 0.96) 96%,
    rgba(247, 243, 236, 1) 100%
  );

  ${mobile} {
    inset: 0;
    background: linear-gradient(
      180deg,
      rgba(255, 253, 249, 0.88) 0%,
      rgba(255, 253, 249, 0.36) 13%,
      rgba(247, 243, 236, 0) 24%,
      rgba(247, 243, 236, 0) 60%,
      rgba(247, 243, 236, 0.74) 77%,
      rgba(247, 243, 236, 0.96) 92%,
      rgba(247, 243, 236, 1) 100%
    );
  }
`;

const captionFade = keyframes`
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
`;

const ChapterRailWrap = styled.div`
  position: absolute;
  right: 28px;
  top: 41%;
  transform: translateY(-50%);
  z-index: 6;
  width: 204px;
  display: flex;
  flex-direction: column;
  background: rgba(255, 253, 249, 0.88);
  backdrop-filter: blur(16px);
  border: 1px solid rgba(212, 198, 178, 0.82);
  border-radius: 10px;
  box-shadow: 0 14px 36px -22px rgba(43, 38, 32, 0.28);

  ${tablet} {
    right: 18px;
    width: 186px;
  }

  ${mobile} {
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    width: auto;
    transform: none;
    border: 0;
    border-radius: 0;
    box-shadow: none;
    backdrop-filter: none;
    background: linear-gradient(
      180deg,
      rgba(255, 253, 249, 0.94) 0%,
      rgba(255, 253, 249, 0.68) 76%,
      rgba(255, 253, 249, 0) 100%
    );
  }
`;

const ChapterRail = styled.div`
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 28px;
  padding: 16px 32px 16px 16px;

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
    gap: 24px;
    padding: 14px 30px 14px 14px;

    &::before {
      right: 15px;
      top: 22px;
      bottom: 22px;
    }
  }

  ${mobile} {
    flex-direction: row;
    justify-content: space-between;
    align-items: center;
    padding: 6px 12px 6px;
    gap: 4px;

    &::before {
      display: none;
    }
  }
`;

const ChapterProgress = styled.span`
  position: absolute;
  right: 17px;
  top: 24px;
  bottom: 24px;
  width: 1px;
  background: ${salon.accent};
  transform-origin: top center;
  transform: scaleY(var(--p, 0.34));
  pointer-events: none;

  ${tablet} {
    right: 15px;
    top: 22px;
    bottom: 22px;
  }

  ${mobile} {
    right: 0;
    left: 0;
    top: 0;
    bottom: auto;
    width: auto;
    height: 1.5px;
    transform-origin: left center;
    transform: scaleX(var(--p, 0.34));
  }
`;

const ChapterBtn = styled("button", {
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
    width: ${(p) => (p.$active ? "11px" : "6px")};
    height: ${(p) => (p.$active ? "11px" : "6px")};
    border-radius: 50%;
    border: ${(p) => (p.$active ? `1.5px solid ${salon.accent}` : "none")};
    background: ${(p) =>
      p.$active
        ? `radial-gradient(circle, ${salon.accent} 0 2px, ${salon.bgElevated} 2.4px 100%)`
        : salon.lineStrong};
    transition: background 0.24s ${salon.ease}, border-color 0.24s ${salon.ease};
  }

  ${mobile} {
    align-items: center;
    justify-content: center;
    text-align: center;
    flex: 1;
    min-height: 44px;
    padding: 4px 2px;

    &::after {
      display: none;
    }
  }
`;

const ChapterNum = styled("span", {
  shouldForwardProp: (prop) => prop !== "$active",
})<{ $active?: boolean }>`
  font-family: ${salon.mono};
  font-size: 0.72rem;
  letter-spacing: 0.06em;
  font-variant-numeric: tabular-nums;
  color: ${(p) => (p.$active ? salon.accent : "inherit")};
`;

const ChapterLabel = styled("span", {
  shouldForwardProp: (prop) => prop !== "$active",
})<{ $active: boolean }>`
  font-family: ${salon.sans};
  font-size: 0.78rem;
  font-weight: ${(p) => (p.$active ? 600 : 400)};
  white-space: nowrap;

  ${mobile} {
    font-size: 0.69rem;
  }
`;

const ChapterCaptionBand = styled.div`
  border-top: 1px solid ${salon.line};
  padding: 12px 32px 14px 16px;
  text-align: right;
  min-height: 68px;
  display: flex;
  align-items: flex-start;
  justify-content: flex-end;

  ${tablet} {
    padding: 10px 30px 12px 14px;
    min-height: 64px;
  }

  ${mobile} {
    border-top: 1px solid rgba(230, 221, 207, 0.72);
    padding: 6px 14px 10px;
    min-height: auto;
    text-align: center;
    justify-content: center;
  }
`;

const ChapterCaptionText = styled.p`
  margin: 0;
  font-family: ${salon.sans};
  font-size: 0.74rem;
  line-height: 1.48;
  color: ${salon.inkSoft};
  animation: ${captionFade} 0.36s ${salon.ease} both;

  ${mobile} {
    font-size: 0.71rem;
    line-height: 1.38;
    max-width: 320px;
  }

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;

const LowerOverlay = styled.div`
  position: relative;
  z-index: 5;
  width: 100%;
  max-width: ${salon.maxw};
  margin: 0 auto;
  padding: 0 28px 18px;
  display: flex;
  flex-direction: column;
  gap: 16px;

  ${tablet} {
    gap: 14px;
    padding: 0 20px 18px;
  }

  ${mobile} {
    gap: 10px;
    padding: 0 16px 52px;
    background: transparent;

    @media (max-height: 700px) {
      gap: 8px;
      padding: 0 14px 48px;
    }
  }
`;

const HeadlineRow = styled("div", {
  shouldForwardProp: (prop) => prop !== "$mobileHidden",
})<{ $mobileHidden: boolean }>`
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 24px;

  ${mobile} {
    display: ${(p) => (p.$mobileHidden ? "none" : "flex")};
    flex-direction: column;
    align-items: flex-start;
    gap: 5px;
  }
`;

const Headline = styled.h1`
  font-family: ${salon.serif};
  font-weight: 400;
  font-size: clamp(2.65rem, 3.95vw, 3.6rem);
  line-height: 1.02;
  letter-spacing: -0.022em;
  color: ${salon.ink};
  text-shadow: 0 1px 20px rgba(247, 243, 236, 0.94);

  em {
    font-style: italic;
    color: ${salon.accent};

    &:lang(zh-TW) {
      font-style: normal;
    }
  }

  ${mobile} {
    width: 100%;
    font-size: clamp(1.72rem, 7vw, 2.2rem);
    line-height: 1.04;
    text-shadow: 0 1px 16px rgba(247, 243, 236, 0.96);
  }
`;

const MobileScrollCue = styled("span", {
  shouldForwardProp: (prop) => prop !== "$hidden",
})<{ $hidden: boolean }>`
  display: none;

  ${mobile} {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    font-family: ${salon.sans};
    font-size: 0.73rem;
    color: ${salon.inkSoft};
    white-space: nowrap;
    flex-shrink: 0;
    opacity: ${(p) => (p.$hidden ? 0 : 0.92)};
    transition: opacity 0.28s ${salon.ease};
    pointer-events: none;
  }
`;

const CommissionDock = styled("div", {
  shouldForwardProp: (prop) => prop !== "$mobileOpen",
})<{ $mobileOpen: boolean }>`
  width: 100%;
  display: flex;
  align-items: stretch;
  justify-content: space-between;
  gap: 0;
  padding: 0 10px 0 16px;
  min-height: 54px;
  background: rgba(255, 253, 249, 0.91);
  backdrop-filter: blur(18px);
  border: 1px solid ${salon.lineStrong};
  border-radius: 10px;
  box-shadow: ${salon.shadow};

  ${tablet} {
    flex-wrap: wrap;
    padding: 0;
    min-height: auto;
  }

  ${mobile} {
    display: ${(p) => (p.$mobileOpen ? "flex" : "none")};
    flex-direction: column;
    padding: 0;
    background: rgba(255, 253, 249, 0.96);
  }
`;

const KeepsakeRow = styled.div`
  display: inline-flex;
  align-items: stretch;
  gap: 4px;
  flex-shrink: 0;

  ${tablet} {
    width: 100%;
    padding: 0 12px;
    border-bottom: 1px solid ${salon.line};
    justify-content: space-between;
  }

  ${mobile} {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 0;
    padding: 0;
    border-bottom: 1px solid ${salon.line};
  }
`;

const KeepsakeTab = styled("button", {
  shouldForwardProp: (prop) => prop !== "$active",
})<{ $active: boolean }>`
  position: relative;
  flex: 0 0 auto;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  padding: 15px 10px;
  background: transparent;
  border: 0;
  color: ${(p) => (p.$active ? salon.ink : salon.inkSoft)};
  font-family: ${salon.sans};
  font-size: 0.78rem;
  font-weight: ${(p) => (p.$active ? 600 : 400)};
  cursor: pointer;
  white-space: nowrap;
  transition: color 0.22s ${salon.ease};

  &::after {
    content: "";
    position: absolute;
    left: 10px;
    right: 10px;
    bottom: 0;
    height: 2px;
    background: ${(p) => (p.$active ? salon.accent : salon.lineStrong)};
    transform: scaleX(${(p) => (p.$active ? 1 : 0)});
    transform-origin: center;
    transition: transform 0.3s ${salon.ease}, background 0.22s ${salon.ease};
  }

  &:hover {
    color: ${salon.ink};

    &::after {
      transform: scaleX(1);
    }
  }

  &:focus-visible {
    outline: 2px solid ${salon.accent};
    outline-offset: -3px;
    border-radius: 4px;
  }

  @media (prefers-reduced-motion: reduce) {
    &::after {
      transition: none;
    }
  }

  ${mobile} {
    min-height: 42px;
    padding: 10px 8px;
    border-bottom: 1px solid ${salon.line};

    &:nth-of-type(odd) {
      border-right: 1px solid ${salon.line};
    }

    &:nth-of-type(n + 3) {
      border-bottom: 0;
    }

    &::after {
      left: 14px;
      right: 14px;
    }
  }
`;

const TabPrice = styled.span`
  font-family: ${salon.mono};
  font-size: 0.72rem;
  color: ${salon.inkMuted};
  font-variant-numeric: tabular-nums;
`;

const BarDivider = styled.span`
  align-self: center;
  width: 1px;
  height: 22px;
  background: ${salon.line};
  margin: 0 6px;
  flex-shrink: 0;

  ${tablet} {
    display: none;
  }
`;

const DockControls = styled.div`
  display: contents;

  ${tablet} {
    display: flex;
    width: 100%;
    padding: 8px 12px;
    justify-content: space-between;
    align-items: center;
    flex-wrap: wrap;
    gap: 10px;
  }

  ${mobile} {
    display: flex;
    padding: 10px;
    flex-direction: column;
    align-items: stretch;
    gap: 8px;
  }
`;

const UnderlineGroup = styled.div`
  display: inline-flex;
  align-items: stretch;
  gap: 2px;
  flex-shrink: 0;

  ${tablet} {
    align-items: center;
    gap: 4px;
  }

  ${mobile} {
    width: 100%;
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    border-bottom: 1px solid ${salon.line};
    padding-bottom: 4px;

    &:last-of-type {
      border-bottom: 0;
      padding-bottom: 0;
    }
  }
`;

const UnderlineBtn = styled("button", {
  shouldForwardProp: (prop) => prop !== "$active",
})<{ $active: boolean }>`
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  border: 0;
  padding: 15px 9px;
  background: transparent;
  color: ${(p) => (p.$active ? salon.ink : salon.inkSoft)};
  font-family: ${salon.sans};
  font-size: 0.76rem;
  font-weight: ${(p) => (p.$active ? 600 : 400)};
  cursor: pointer;
  white-space: nowrap;
  transition: color 0.22s ${salon.ease};

  &::after {
    content: "";
    position: absolute;
    left: 9px;
    right: 9px;
    bottom: 0;
    height: 2px;
    background: ${(p) => (p.$active ? salon.accent : salon.lineStrong)};
    transform: scaleX(${(p) => (p.$active ? 1 : 0)});
    transform-origin: center;
    transition: transform 0.3s ${salon.ease}, background 0.22s ${salon.ease};
  }

  &:hover {
    color: ${salon.ink};

    &::after {
      transform: scaleX(1);
    }
  }

  &:focus-visible {
    outline: 2px solid ${salon.accent};
    outline-offset: -3px;
    border-radius: 4px;
  }

  @media (prefers-reduced-motion: reduce) {
    &::after {
      transition: none;
    }
  }

  ${tablet} {
    padding: 8px 9px;
  }

  ${mobile} {
    min-height: 38px;
    padding: 8px 6px;
    font-size: 0.75rem;
    text-align: center;
  }
`;

const UploadCta = styled(Link)`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  padding: 9px 17px;
  border: 0;
  border-radius: 999px;
  background: ${salon.btnBg};
  color: ${salon.btnInk};
  font-family: ${salon.sans};
  font-size: 0.8rem;
  font-weight: 600;
  letter-spacing: 0.01em;
  text-decoration: none;
  cursor: pointer;
  white-space: nowrap;
  flex-shrink: 0;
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

const DesktopCtaSlot = styled.div`
  display: inline-flex;
  align-items: center;
  margin-left: 12px;
  flex-shrink: 0;

  ${tablet} {
    margin-left: auto;
  }

  ${mobile} {
    display: none;
  }
`;

const MobileActionBar = styled.div`
  display: none;

  ${mobile} {
    display: flex;
    align-items: center;
    gap: 8px;
    width: 100%;
  }
`;

const MobileOptionsBtn = styled("button", {
  shouldForwardProp: (prop) => prop !== "$open",
})<{ $open: boolean }>`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  min-height: 44px;
  padding: 0 13px;
  border-radius: 999px;
  border: 1px solid ${(p) => (p.$open ? salon.gold : salon.lineStrong)};
  background: rgba(255, 253, 249, 0.94);
  backdrop-filter: blur(16px);
  color: ${salon.ink};
  box-shadow: ${salon.shadowSm};
  font-family: ${salon.sans};
  font-size: 0.78rem;
  font-weight: 500;
  white-space: nowrap;
  flex-shrink: 0;
  cursor: pointer;
  transition: border-color 0.22s ${salon.ease}, background 0.22s ${salon.ease};

  &:focus-visible {
    outline: 2px solid ${salon.accent};
    outline-offset: 2px;
  }
`;

const MetalDot = styled("span", {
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

const ChevronWrap = styled("span", {
  shouldForwardProp: (prop) => prop !== "$open",
})<{ $open: boolean }>`
  display: inline-flex;
  align-items: center;
  color: ${salon.inkSoft};
  transform: rotate(${(p) => (p.$open ? "180deg" : "0deg")});
  transition: transform 0.24s ${salon.ease};

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`;

const MobileUploadCta = styled(UploadCta)`
  flex: 1 1 auto;
  min-width: 0;
  min-height: 44px;
  padding: 10px 14px;
  font-size: 0.82rem;
`;

const ScrollHint = styled("a", {
  shouldForwardProp: (prop) => prop !== "$dim",
})<{ $dim: boolean }>`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding-bottom: 4px;
  font-family: ${salon.sans};
  font-size: 0.78rem;
  color: ${salon.inkSoft};
  opacity: ${(p) => (p.$dim ? 0.38 : 0.92)};
  white-space: nowrap;
  flex-shrink: 0;
  transition: opacity 0.28s ${salon.ease}, color 0.2s ${salon.ease};

  &:hover {
    color: ${salon.ink};
  }

  &:focus-visible {
    outline: 2px solid ${salon.accent};
    outline-offset: 4px;
    border-radius: 4px;
  }

  ${mobile} {
    display: none;
  }
`;

const CollectionBar = styled.a`
  position: relative;
  z-index: 6;
  height: 40px;
  flex-shrink: 0;
  width: 100%;
  padding: 0 28px;
  display: flex;
  align-items: center;
  justify-content: flex-start;
  background: ${salon.bgElevated};
  border-top: 1px solid ${salon.line};
  border-bottom: 1px solid ${salon.line};
  font-family: ${salon.mono};
  font-size: 0.7rem;
  letter-spacing: 0.14em;
  color: ${salon.inkSoft};
  transition: color 0.15s ease;

  &:hover {
    color: ${salon.accent};
  }

  &:focus-visible {
    outline: 2px solid ${salon.accent};
    outline-offset: -2px;
  }

  ${mobile} {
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
 * inscription into the brushed metal reverse using multiply-blended oxidized
 * troughs, inner bevel shadows, and lower-right metallic rim catchlights.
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

  // 1) Carved heart centered in upper-middle brushed field
  const heartX = cx;
  const heartY = cy - discR * 0.33;
  const heartSize = discR * 0.19;

  // Lower-right bevel catchlight
  octx.save();
  octx.translate(1.8, 2.2);
  traceHeart(octx, heartX, heartY, heartSize);
  octx.fillStyle = rimCatchlight;
  octx.fill();
  octx.restore();

  // Deep oxidized recessed heart floor (multiply preserves radial lathe grain)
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

  // Recessed inner top-left shadow wall + subtle satin laser micro-glints
  octx.clip();
  octx.globalCompositeOperation = "source-over";
  octx.save();
  octx.translate(2.0, 2.4);
  traceHeart(octx, heartX, heartY, heartSize);
  octx.strokeStyle = innerShadow;
  octx.lineWidth = 4.2;
  octx.stroke();
  octx.restore();

  // Delicate laser-peened micro-starlight flecks inside carved heart
  const flecks = [
    { dx: -0.34, dy: -0.26, r: 2.2, a: 0.42 },
    { dx: 0.36, dy: -0.32, r: 2.6, a: 0.48 },
    { dx: 0.04, dy: 0.22, r: 2.0, a: 0.36 },
    { dx: -0.18, dy: 0.06, r: 1.3, a: 0.26 },
    { dx: 0.24, dy: 0.04, r: 1.4, a: 0.28 },
  ];
  for (const fl of flecks) {
    const fx = heartX + fl.dx * heartSize;
    const fy = heartY + fl.dy * heartSize;
    octx.save();
    octx.strokeStyle = isBrass
      ? `rgba(248, 232, 192, ${fl.a})`
      : `rgba(238, 242, 248, ${fl.a})`;
    octx.lineWidth = 1.1;
    octx.lineCap = "round";
    octx.beginPath();
    octx.moveTo(fx - fl.r * 1.9, fy);
    octx.lineTo(fx + fl.r * 1.9, fy);
    octx.moveTo(fx, fy - fl.r * 1.9);
    octx.lineTo(fx, fy + fl.r * 1.9);
    octx.stroke();
    octx.fillStyle = isBrass
      ? `rgba(255, 244, 214, ${fl.a * 1.1})`
      : `rgba(248, 250, 255, ${fl.a * 1.1})`;
    octx.beginPath();
    octx.arc(fx, fy, fl.r * 0.55, 0, Math.PI * 2);
    octx.fill();
    octx.restore();
  }
  octx.restore();

  // Helper for 3-pass recessed laser-etched serif lettering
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

    // Lower-right metallic highlight lip
    octx.fillStyle = rimCatchlight;
    octx.fillText(text, cx + bevelOffset, y + bevelOffset * 1.25);

    // Deep oxidized groove blended over brushed radial texture
    octx.globalCompositeOperation = "multiply";
    octx.fillStyle = etchFill;
    octx.fillText(text, cx, y);

    // Crisp upper-left recessed shadow edge
    octx.globalCompositeOperation = "source-over";
    octx.fillStyle = isBrass
      ? "rgba(26, 18, 7, 0.28)"
      : "rgba(12, 14, 18, 0.28)";
    octx.fillText(text, cx - bevelOffset * 0.45, y - bevelOffset * 0.5);
    octx.restore();
  };

  // 2) Primary engraved pet name
  const nameSize = Math.round(discR * 0.435);
  drawRecessedText(
    "Milo",
    cy + discR * 0.09,
    `400 ${nameSize}px ${serifFont}`,
    deepEtch,
    1.35
  );

  // 3) Delicate engraved center hairline divider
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

  // 4) Tender italic companion inscription
  const subSize = Math.round(discR * 0.165);
  drawRecessedText(
    "Always loved",
    cy + discR * 0.425,
    `italic 400 ${subSize}px ${serifFont}`,
    softEtch,
    0.95
  );
}

/**
 * Generates an engraved reverse medallion canvas (brushed stainless steel or
 * brushed golden brass) with Tailtelier's recessed heart and serif inscription.
 */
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

/**
 * Extracts the authentic cream-bordered pet photograph print from the studio
 * tray plate along its measured paper contour and casts a soft velvet shadow,
 * keeping zero diagonal tray-rail artifacts on the full-screen portrait canvas.
 */
function createPortraitPhotoCanvas(base: HTMLImageElement): HTMLCanvasElement {
  const sx = 678;
  const sy = 138;
  const sw = 352;
  const sh = 342;
  const pad = 28;

  const off = document.createElement("canvas");
  off.width = sw + pad * 2;
  off.height = sh + pad * 2;
  const octx = off.getContext("2d");
  if (!octx) return off;

  // Measured paper print vertices relative to (sx, sy) with slight natural curl
  const tracePaper = (c: CanvasRenderingContext2D, ox: number, oy: number) => {
    const tl = { x: 758 - sx + ox, y: 161 - sy + oy };
    const tr = { x: 1003 - sx + ox, y: 182 - sy + oy };
    const br = { x: 966 - sx + ox, y: 449 - sy + oy };
    const bl = { x: 703 - sx + ox, y: 426 - sy + oy };
    c.beginPath();
    c.moveTo(tl.x, tl.y);
    c.quadraticCurveTo(
      (tl.x + tr.x) * 0.5,
      (tl.y + tr.y) * 0.5 + 8,
      tr.x,
      tr.y
    );
    c.quadraticCurveTo(
      (tr.x + br.x) * 0.5 - 3,
      (tr.y + br.y) * 0.5,
      br.x,
      br.y
    );
    c.quadraticCurveTo(
      (br.x + bl.x) * 0.5,
      (br.y + bl.y) * 0.5 + 6,
      bl.x,
      bl.y
    );
    c.quadraticCurveTo(
      (bl.x + tl.x) * 0.5 + 4,
      (bl.y + tl.y) * 0.5,
      tl.x,
      tl.y
    );
    c.closePath();
  };

  // Soft warm daylight contact shadow directly under the photographic print
  octx.save();
  octx.shadowColor = "rgba(43, 34, 24, 0.34)";
  octx.shadowBlur = 20;
  octx.shadowOffsetX = 4;
  octx.shadowOffsetY = 9;
  octx.fillStyle = "rgba(245, 240, 232, 1)";
  tracePaper(octx, pad, pad);
  octx.fill();
  octx.restore();

  // Crisp photographic print clipped cleanly to its exact bowed paper border
  octx.save();
  tracePaper(octx, pad, pad);
  octx.clip();
  octx.drawImage(base, sx, sy, sw, sh, pad, pad, sw, sh);
  octx.restore();

  return off;
}

/**
 * Samples pure interior sunlit oatmeal-parchment suede texture (zero leather
 * rail or inner wall edges) so full-screen portrait mobile gets seamless warm
 * linen-suede grain corner-to-corner.
 */
function createPortraitVelvetCanvas(base: HTMLImageElement): HTMLCanvasElement {
  const off = document.createElement("canvas");
  off.width = 300;
  off.height = 310;
  const octx = off.getContext("2d");
  if (!octx) return off;
  octx.drawImage(base, 360, 250, 300, 310, 0, 0, 300, 310);
  return off;
}

/**
 * Draws a restrained, warm sunlit ivory-champagne reflection pool on the suede
 * tray beneath the solid-metal medallions as they lift and turn.
 */
function drawWarmAmbientPool(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  intensity: number,
  warmth: number
) {
  if (intensity <= 0.005) return;
  ctx.save();
  const r = Math.round(lerp(255, 255, warmth));
  const g = Math.round(lerp(252, 244, warmth));
  const b = Math.round(lerp(245, 222, warmth));
  const grad = ctx.createRadialGradient(cx, cy, radius * 0.12, cx, cy, radius);
  grad.addColorStop(0, `rgba(${r}, ${g}, ${b}, ${intensity})`);
  grad.addColorStop(0.54, `rgba(${r}, ${g}, ${b}, ${intensity * 0.42})`);
  grad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/**
 * Draws calibrated burnished-gold jeweler proofing geometry around the medallion
 * during Stage 02 (Studio Proof), adapting its reference ray to connect cleanly
 * toward the source pet photograph on both desktop and portrait mobile.
 */
function drawProofGuides(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  alpha: number,
  drawRatio: number,
  orbitRad: number,
  photoTarget?: { x: number; y: number }
) {
  if (alpha <= 0.01 || drawRatio <= 0.01) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.lineWidth = Math.max(1.15, radius * 0.0065);
  ctx.lineCap = "round";

  // Concentric orbiting arcs
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(orbitRad);

  ctx.strokeStyle = "rgba(122, 93, 49, 0.78)";
  const startA = -Math.PI * 0.62;
  const endA = startA + Math.PI * 1.18 * drawRatio;
  ctx.beginPath();
  ctx.arc(0, 0, radius * 1.12, startA, endA);
  ctx.stroke();

  ctx.strokeStyle = "rgba(138, 109, 63, 0.46)";
  ctx.beginPath();
  ctx.arc(
    radius * 0.05,
    -radius * 0.02,
    radius * 0.76,
    -Math.PI * 0.4,
    -Math.PI * 0.4 + Math.PI * 1.35 * drawRatio
  );
  ctx.stroke();

  // Diagonal portrait calibration axis
  const axisLen = radius * 1.24 * drawRatio;
  ctx.strokeStyle = "rgba(122, 93, 49, 0.64)";
  ctx.beginPath();
  ctx.moveTo(radius * 0.18, -axisLen);
  ctx.lineTo(-radius * 0.06, axisLen * 0.92);
  ctx.stroke();
  ctx.restore();

  // Angled caliper ray connecting portrait center toward the source photograph
  ctx.strokeStyle = "rgba(122, 93, 49, 0.64)";
  ctx.beginPath();
  if (photoTarget) {
    const startX = cx - radius * 0.08;
    const startY = cy + radius * 0.04;
    const endX = lerp(startX, photoTarget.x, drawRatio);
    const endY = lerp(startY, photoTarget.y, drawRatio);
    ctx.moveTo(startX, startY);
    ctx.lineTo(endX, endY);
  } else {
    ctx.moveTo(cx - radius * 0.14, cy + radius * 0.06);
    ctx.lineTo(cx + radius * 1.32 * drawRatio, cy - radius * 0.34 * drawRatio);
  }
  ctx.stroke();

  // Upper & lower precision leader brackets
  if (drawRatio > 0.45) {
    const bAlpha = smoothstep(0.45, 1, drawRatio) * alpha;
    ctx.globalAlpha = bAlpha;
    ctx.strokeStyle = "rgba(122, 93, 49, 0.74)";
    if (photoTarget) {
      ctx.beginPath();
      ctx.moveTo(cx - radius * 0.48, cy - radius * 0.96);
      ctx.lineTo(cx - radius * 0.74, cy - radius * 1.2);
      ctx.lineTo(cx - radius * 1.04, cy - radius * 1.2);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(cx + radius * 0.5, cy + radius * 0.66);
      ctx.lineTo(cx + radius * 0.78, cy + radius * 0.94);
      ctx.lineTo(cx + radius * 1.04, cy + radius * 0.94);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(cx + radius * 0.24, cy - radius * 0.88);
      ctx.lineTo(cx + radius * 0.56, cy - radius * 1.26);
      ctx.lineTo(cx + radius * 0.92, cy - radius * 1.26);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(cx + radius * 0.54, cy + radius * 0.52);
      ctx.lineTo(cx + radius * 0.88, cy + radius * 0.84);
      ctx.lineTo(cx + radius * 1.18, cy + radius * 0.84);
      ctx.stroke();
    }
  }

  ctx.restore();
}

interface Medallion3DOptions {
  frontDraw: (
    c: CanvasRenderingContext2D,
    drawSize: number,
    discR: number
  ) => void;
  backImg: CanvasImageSource;
  cx: number;
  cy: number;
  drawSize: number;
  rollRad: number;
  yawRad: number;
  elevation: number;
  shadowOpacity: number;
  rimTone: RimTone;
  sheenIntensity?: number;
  sheenPos?: number;
  alpha?: number;
}

/**
 * Renders a tactile 3D solid-metal medallion with foreshortened Y-axis coin
 * turn, extruded machined rim thickness, elevation-responsive velvet shadow,
 * and warm gallery specular catchlight. At yaw = 0, roll = 0, elevation = 0,
 * it stays pixel-registered to the static studio plate for zero-flicker load.
 */
function drawMedallion3D(ctx: CanvasRenderingContext2D, opts: Medallion3DOptions) {
  const {
    frontDraw,
    backImg,
    cx,
    cy,
    drawSize,
    rollRad,
    yawRad,
    elevation,
    shadowOpacity,
    rimTone,
    sheenIntensity = 0,
    sheenPos = 0,
    alpha = 1,
  } = opts;

  if (alpha <= 0.004) return;

  const discR = drawSize * 0.3635;
  const cosY = Math.cos(yawRad);
  const sinY = Math.sin(yawRad);
  const absCos = Math.abs(cosY);
  const absSin = Math.abs(sinY);
  const scaleX = Math.max(0.024, absCos);
  const showingBack = cosY < 0;

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(cx, cy);

  // 1) Soft warm daylight contact shadow on the oatmeal suede that widens subtly
  //    on lift and compresses horizontally as the coin turns edge-on.
  ctx.save();
  const shX = discR * (0.07 + elevation * 0.11);
  const shY = discR * (0.13 + elevation * 0.19);
  const shRadius = discR * (1.2 + elevation * 0.18);
  const shScaleX = Math.max(0.36, 0.36 + 0.64 * absCos);
  ctx.translate(shX, shY);
  ctx.scale(shScaleX, 1);
  const shGrad = ctx.createRadialGradient(0, 0, shRadius * 0.42, 0, 0, shRadius);
  const coreAlpha = (0.42 - elevation * 0.12) * shadowOpacity;
  const midAlpha = (0.19 - elevation * 0.04) * shadowOpacity;
  shGrad.addColorStop(0, `rgba(43, 34, 24, ${coreAlpha})`);
  shGrad.addColorStop(0.68, `rgba(43, 34, 24, ${midAlpha})`);
  shGrad.addColorStop(1, "rgba(43, 34, 24, 0)");
  ctx.fillStyle = shGrad;
  ctx.beginPath();
  ctx.arc(0, 0, shRadius, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.rotate(rollRad);

  // Physical thickness of the solid machined metal coin edge
  const thickness = discR * 0.145;
  const xNear = (showingBack ? -0.5 : 0.5) * thickness * sinY;
  const xFar = -xNear;

  // 2) Extruded machined solid-metal rim visible during any 3D yaw turn
  if (absSin > 0.022) {
    const rimGrad = ctx.createLinearGradient(0, -discR, 0, discR);
    if (rimTone === "brass") {
      rimGrad.addColorStop(0, "#4b391e");
      rimGrad.addColorStop(0.24, "#a68852");
      rimGrad.addColorStop(0.45, "#f3e2b7");
      rimGrad.addColorStop(0.64, "#bc9d62");
      rimGrad.addColorStop(0.84, "#6f5730");
      rimGrad.addColorStop(1, "#2f2412");
    } else if (rimTone === "steel") {
      rimGrad.addColorStop(0, "#3d4249");
      rimGrad.addColorStop(0.24, "#949ca6");
      rimGrad.addColorStop(0.45, "#f2eee6");
      rimGrad.addColorStop(0.64, "#99a1ab");
      rimGrad.addColorStop(0.84, "#575d66");
      rimGrad.addColorStop(1, "#25292e");
    } else {
      rimGrad.addColorStop(0, "#4d3d22");
      rimGrad.addColorStop(0.24, "#b09563");
      rimGrad.addColorStop(0.45, "#f6e6c0");
      rimGrad.addColorStop(0.66, "#b69b67");
      rimGrad.addColorStop(0.86, "#6b5632");
      rimGrad.addColorStop(1, "#2e2414");
    }

    const slices = 14;
    ctx.fillStyle = rimGrad;
    for (let i = 0; i <= slices; i++) {
      const f = i / slices;
      const sx = lerp(xFar, xNear, f);
      ctx.beginPath();
      ctx.ellipse(sx, 0, discR * scaleX, discR * 0.996, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Subtle warm gallery bevel catchlight along the leading milled edge
    ctx.save();
    ctx.strokeStyle =
      rimTone === "steel"
        ? `rgba(248, 244, 236, ${0.34 * absSin})`
        : `rgba(255, 241, 206, ${0.42 * absSin})`;
    ctx.lineWidth = Math.max(1, discR * 0.011);
    ctx.beginPath();
    ctx.ellipse(xNear, 0, discR * scaleX, discR * 0.992, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // 3) Visible coin face (front engraved portrait or lathe-brushed reverse)
  ctx.save();
  ctx.translate(xNear, 0);
  ctx.scale(scaleX, 1);

  if (!showingBack) {
    frontDraw(ctx, drawSize, discR);
  } else {
    ctx.drawImage(
      backImg,
      -drawSize * 0.5,
      -drawSize * 0.549,
      drawSize,
      drawSize
    );
  }

  // 4) Warm directional Fresnel sheen + subtle perspective depth shading
  const totalSheen = Math.min(0.46, sheenIntensity + absSin * 0.24);
  if (totalSheen > 0.01 || absSin > 0.03) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, discR * 0.99, 0, Math.PI * 2);
    ctx.clip();

    if (absSin > 0.03) {
      // Gentle studio side-shading so angled faces feel physically lit
      const limbGrad = ctx.createLinearGradient(-discR, 0, discR, 0);
      const darkEdge = `rgba(10, 9, 8, ${0.22 * absSin})`;
      const warmEdge = `rgba(255, 240, 210, ${0.14 * absSin})`;
      if (sinY >= 0) {
        limbGrad.addColorStop(0, darkEdge);
        limbGrad.addColorStop(0.55, "rgba(0, 0, 0, 0)");
        limbGrad.addColorStop(1, warmEdge);
      } else {
        limbGrad.addColorStop(0, warmEdge);
        limbGrad.addColorStop(0.45, "rgba(0, 0, 0, 0)");
        limbGrad.addColorStop(1, darkEdge);
      }
      ctx.fillStyle = limbGrad;
      ctx.fillRect(-discR, -discR, discR * 2, discR * 2);
    }

    if (totalSheen > 0.01) {
      const bandX = sheenPos * discR * 1.15;
      const specGrad = ctx.createLinearGradient(
        bandX - discR * 0.62,
        -discR,
        bandX + discR * 0.62,
        discR
      );
      specGrad.addColorStop(0, "rgba(255, 245, 224, 0)");
      specGrad.addColorStop(0.5, `rgba(255, 244, 218, ${totalSheen})`);
      specGrad.addColorStop(1, "rgba(255, 245, 224, 0)");
      ctx.fillStyle = specGrad;
      ctx.fillRect(-discR, -discR, discR * 2, discR * 2);
    }
    ctx.restore();
  }

  ctx.restore();
  ctx.restore();
}

export function Hero() {
  const t = useTranslations("hero");
  const { designMode, setDesignMode } = useCart();

  const [selectedSlug, setSelectedSlug] = useState<string>("collar-tags");
  const [selectedMetal, setSelectedMetal] = useState<MetalKey>("steel");
  const [activeStage, setActiveStage] = useState<StageKey>("proof");
  const [canvasReady, setCanvasReady] = useState(false);
  const [mobileDockOpen, setMobileDockOpen] = useState(false);

  const runwayRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const progressBarRef = useRef<HTMLSpanElement>(null);
  const headlineRef = useRef<HTMLHeadingElement>(null);

  // Refs shared with the demand-driven 60fps canvas loop (zero React re-renders per frame).
  const targetPRef = useRef<number>(0.34); // Opens directly on Stage 02 Studio Proof
  const currentPRef = useRef<number>(0.34);
  const manualOverrideRef = useRef<number | null>(null);
  const manualScrollYRef = useRef<number>(0);
  const dockOpenScrollYRef = useRef<number>(0);

  const metalRef = useRef<MetalKey>("steel");
  const targetMetalBlendRef = useRef<number>(0); // 0 = steel, 1 = brass
  const currentMetalBlendRef = useRef<number>(0);
  const userToggledMetalRef = useRef<boolean>(false);
  const metalSheenRef = useRef<number>(0);

  const wakeLoopRef = useRef<() => void>(() => {});
  const imgsRef = useRef<{
    base: HTMLImageElement | null;
    blank: HTMLImageElement | null;
    reverseBrass: HTMLCanvasElement | HTMLImageElement | null;
    reverseSteel: HTMLCanvasElement | HTMLImageElement | null;
    brass: HTMLImageElement | null;
    steel: HTMLImageElement | null;
    portraitPhoto: HTMLCanvasElement | null;
    portraitVelvet: HTMLCanvasElement | null;
  }>({
    base: null,
    blank: null,
    reverseBrass: null,
    reverseSteel: null,
    brass: null,
    steel: null,
    portraitPhoto: null,
    portraitVelvet: null,
  });

  const handleMetalChange = useCallback((nextMetal: MetalKey) => {
    setSelectedMetal((prev) => {
      if (prev !== nextMetal) {
        userToggledMetalRef.current = true;
        metalSheenRef.current = 1;
      }
      return nextMetal;
    });
  }, []);

  useEffect(() => {
    metalRef.current = selectedMetal;
    targetMetalBlendRef.current = selectedMetal === "brass" ? 1 : 0;
    wakeLoopRef.current();
  }, [selectedMetal]);

  // Close mobile options sheet on Escape key
  useEffect(() => {
    if (!mobileDockOpen) return;
    dockOpenScrollYRef.current =
      typeof window !== "undefined" ? window.scrollY : 0;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setMobileDockOpen(false);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileDockOpen]);

  // Sync scroll position inside the pinned runway to target scrub progress.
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

      // Collapse mobile configurator sheet once visitor scrolls intentionally
      if (Math.abs(window.scrollY - dockOpenScrollYRef.current) > 48) {
        setMobileDockOpen((open) => (open ? false : open));
      }

      // Release manual chapter click override only after deliberate scroll movement.
      if (
        manualOverrideRef.current !== null &&
        Math.abs(window.scrollY - manualScrollYRef.current) > 36
      ) {
        manualOverrideRef.current = null;
      }

      if (manualOverrideRef.current !== null) return;

      const s = clamp01(scrolled / totalTravel);
      // Authored 3-beat scroll curve across the extended runway:
      // 0.00 -> 0.50: Stage 02 Proof (0.34) -> Stage 03 Engraving (0.67) — full 360° solid-metal turn
      // 0.50 -> 0.91: Stage 03 Engraving (0.67) -> Stage 04 Twin Heirlooms (1.00) — seamless orbital parting
      // 0.91 -> 1.00: Settling dwell at Twin Heirlooms before unpinning into the collection.
      const nextP =
        s <= 0.5
          ? 0.34 + (s / 0.5) * 0.33
          : s <= 0.91
            ? 0.67 + ((s - 0.5) / 0.41) * 0.33
            : 1;
      if (Math.abs(nextP - targetPRef.current) > 0.0001) {
        targetPRef.current = nextP;
        wakeLoopRef.current();
      }
    }

    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Preload & decode all studio layers, generate cached steel-reverse & portrait
  // layers once, synchronously paint frame 0 before revealing canvas, and run a
  // demand-driven 60fps loop with zero blank-frame flashes on load or resize.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let cancelled = false;
    let layersLoaded = false;
    let rafId = 0;
    let lastStage: StageKey = "proof";
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    function syncCanvasSize() {
      if (!canvas) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(1, Math.round(canvas.clientWidth * dpr));
      const h = Math.max(1, Math.round(canvas.clientHeight * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
    }

    function paintCurrentFrame(): boolean {
      if (!canvas || !ctx || !layersLoaded) return false;
      syncCanvasSize();
      const {
        base,
        blank,
        reverseBrass,
        reverseSteel,
        brass,
        steel,
        portraitPhoto,
        portraitVelvet,
      } = imgsRef.current;
      if (
        !base ||
        !blank ||
        !reverseBrass ||
        !reverseSteel ||
        !brass ||
        !steel
      ) {
        return false;
      }

      let animating = false;

      // 1) Damped scroll/chapter progress
      const target = targetPRef.current;
      if (reduced) {
        currentPRef.current = target;
      } else {
        const delta = target - currentPRef.current;
        if (Math.abs(delta) < 0.00035) {
          currentPRef.current = target;
        } else {
          currentPRef.current += delta * 0.082;
          animating = true;
        }
      }

      // 2) Smooth metal blend + warm catchlight decay on metal switch
      const targetMetal = targetMetalBlendRef.current;
      if (reduced) {
        currentMetalBlendRef.current = targetMetal;
        metalSheenRef.current = 0;
      } else {
        const mDelta = targetMetal - currentMetalBlendRef.current;
        if (Math.abs(mDelta) < 0.002) {
          currentMetalBlendRef.current = targetMetal;
        } else {
          currentMetalBlendRef.current += mDelta * 0.12;
          animating = true;
        }
        if (metalSheenRef.current > 0.01) {
          metalSheenRef.current *= 0.89;
          animating = true;
        } else {
          metalSheenRef.current = 0;
        }
      }

      const p = currentPRef.current;
      const metalBlend = currentMetalBlendRef.current;
      const primaryMetal = metalRef.current;
      const isBrassPrimary = primaryMetal === "brass";

      if (progressBarRef.current) {
        progressBarRef.current.style.setProperty("--p", p.toFixed(4));
      }

      // Update active stage tab only when crossing stage boundaries
      const nextStage: StageKey =
        p < 0.17
          ? "photo"
          : p < 0.5
            ? "proof"
            : p < 0.83
              ? "engraving"
              : "heirloom";
      if (nextStage !== lastStage) {
        lastStage = nextStage;
        setActiveStage(nextStage);
      }

      const cw = canvas.width;
      const ch = canvas.height;
      const canvasAspect = cw / ch;
      const isPortrait = canvasAspect < 0.92;
      ctx.clearRect(0, 0, cw, ch);

      // Core choreography curves across [0, 1]
      const etchReveal = smoothstep(0.02, 0.33, p);
      const proofLinesDraw = smoothstep(0.08, 0.34, p);
      const proofLinesFade = 1 - smoothstep(0.35, 0.47, p);
      const turnRaw = clamp01((p - 0.35) / 0.31);
      const turnT = smoothstep(0, 1, turnRaw);
      const twinSplit = smoothstep(0.68, 0.98, p);
      const warmTurnBloom = reduced ? 0 : Math.sin(turnT * Math.PI);
      const twinLift = reduced ? 0 : Math.sin(twinSplit * Math.PI);

      // Determine camera, tray backdrop, and medallion registration per orientation
      let baseCx: number;
      let baseCy: number;
      let drawSize: number;
      let photoTarget: { x: number; y: number } | undefined;

      if (isPortrait) {
        // ============================================================
        // PORTRAIT FULL-SCREEN MOBILE CHOREOGRAPHY
        // ============================================================
        const zoom = reduced ? 1 : 1 + smoothstep(0.34, 1.0, p) * 0.045;
        ctx.save();
        ctx.translate(cw * 0.5, ch * 0.5);
        ctx.scale(zoom, zoom);
        ctx.translate(-cw * 0.5, -ch * 0.5);

        // Warm edge-to-edge sunlit oatmeal-parchment suede background (mirrored
        // seamlessly at 1:1 grain aspect so suede nap stays crisp and fine)
        ctx.fillStyle = "#e6dccb";
        ctx.fillRect(0, 0, cw, ch);
        if (portraitVelvet) {
          ctx.save();
          ctx.globalAlpha = 0.96;
          const tileH = Math.ceil(
            cw * (portraitVelvet.height / portraitVelvet.width)
          );
          ctx.drawImage(portraitVelvet, 0, 0, cw, tileH);
          if (tileH < ch) {
            ctx.save();
            ctx.translate(0, tileH * 2);
            ctx.scale(1, -1);
            ctx.drawImage(portraitVelvet, 0, 0, cw, tileH);
            ctx.restore();
          }
          ctx.restore();
        }

        // Delicate sunlit warm-parchment perimeter vignette framing the vertical tray
        const vig = ctx.createRadialGradient(
          cw * 0.5,
          ch * 0.42,
          Math.min(cw, ch) * 0.16,
          cw * 0.5,
          ch * 0.44,
          Math.max(cw, ch) * 0.76
        );
        vig.addColorStop(0, "rgba(255, 251, 243, 0.16)");
        vig.addColorStop(0.62, "rgba(196, 178, 152, 0.08)");
        vig.addColorStop(1, "rgba(138, 118, 92, 0.28)");
        ctx.fillStyle = vig;
        ctx.fillRect(0, 0, cw, ch);

        baseCx = cw * 0.5;
        baseCy = ch * 0.43;
        const portraitRadius = Math.min(cw * 0.34, ch * 0.192);
        drawSize = portraitRadius / 0.3635;

        // Soft warm daylight reflection pool on the suede behind the medallion
        drawWarmAmbientPool(
          ctx,
          baseCx,
          baseCy,
          portraitRadius * 2.25,
          0.14 + warmTurnBloom * 0.12 + twinSplit * 0.06,
          0.55 + metalBlend * 0.45
        );

        // Real pet photograph print resting in the upper portrait space,
        // gliding gently upward as the macro medallion turn takes center stage
        if (portraitPhoto) {
          const toProof = smoothstep(0.0, 0.34, p);
          const toEngrave = smoothstep(0.35, 0.58, p);
          const toHeirloom = smoothstep(0.72, 0.98, p);

          const px =
            cw *
            (lerp(0.56, 0.72, toProof) +
              toEngrave * 0.04 -
              toHeirloom * 0.015);
          const py =
            ch *
            (lerp(0.225, 0.215, toProof) -
              toEngrave * 0.032 +
              toHeirloom * 0.01);
          const photoBaseW = Math.min(cw * 0.45, ch * 0.235);
          const photoW =
            photoBaseW *
            lerp(1.0, 0.84, toProof) *
            lerp(1.0, 0.86, toEngrave) *
            lerp(1.0, 1.06, toHeirloom);
          const photoH = photoW * (portraitPhoto.height / portraitPhoto.width);
          const photoRot = lerp(0.055, 0.095, toProof);
          const photoAlpha =
            lerp(0.96, 0.91, toProof) *
              lerp(1.0, 0.24, toEngrave) +
            toHeirloom * 0.32;

          ctx.save();
          ctx.translate(px, py);
          ctx.rotate(photoRot);
          ctx.globalAlpha = clamp01(photoAlpha);
          ctx.drawImage(
            portraitPhoto,
            -photoW * 0.5,
            -photoH * 0.5,
            photoW,
            photoH
          );
          ctx.restore();

          photoTarget = { x: px - photoW * 0.12, y: py + photoH * 0.04 };
        }
      } else {
        // ============================================================
        // DESKTOP LANDSCAPE GENEVA SALON TRAY CHOREOGRAPHY
        // ============================================================
        const imgAspect = base.naturalWidth / base.naturalHeight;
        let coverW = cw;
        let coverH = ch;
        let ox = 0;
        let oy = 0;
        if (canvasAspect > imgAspect) {
          coverW = cw;
          coverH = cw / imgAspect;
          oy = (ch - coverH) * 0.46;
        } else {
          coverH = ch;
          coverW = ch * imgAspect;
          ox = (cw - coverW) * 0.5;
        }

        // Gentle horology camera push-in (1.0 -> 1.052) as scroll deepens;
        // exact 1.0 at p = 0.34 for pixel-identical initial handoff.
        const zoom = reduced ? 1 : 1 + smoothstep(0.34, 1.0, p) * 0.052;
        ctx.save();
        ctx.translate(cw * 0.5, ch * 0.5);
        ctx.scale(zoom, zoom);
        ctx.translate(-cw * 0.5, -ch * 0.5);

        ctx.drawImage(base, ox, oy, coverW, coverH);

        baseCx = ox + coverW * 0.436;
        baseCy = oy + coverH * 0.445;
        drawSize = coverH * 0.745;

        // Warm salon spotlight glow builds gently during the turn and twin parting
        // (stays 0 at p = 0.34 so landing frame stays pixel-identical to seq-02-proof.jpg)
        const desktopWarmth = warmTurnBloom * 0.14 + twinSplit * 0.09;
        if (desktopWarmth > 0.005) {
          drawWarmAmbientPool(
            ctx,
            baseCx,
            baseCy,
            drawSize * 0.88,
            desktopWarmth,
            0.5 + metalBlend * 0.5
          );
        }
      }

      const discRadius = drawSize * 0.3635;
      const activeReverseImg = isBrassPrimary ? reverseBrass : reverseSteel;
      const activeRimTone: RimTone = isBrassPrimary ? "brass" : "steel";

      // Helper that draws a single finished metal face (smoothly blending steel
      // and brass when the visitor toggles finish so switches feel velvety).
      const drawSelectedSolidFront = (
        c: CanvasRenderingContext2D,
        size: number
      ) => {
        if (metalBlend <= 0.01) {
          c.drawImage(steel, -size * 0.5, -size * 0.547, size, size);
        } else if (metalBlend >= 0.99) {
          c.drawImage(brass, -size * 0.5, -size * 0.547, size, size);
        } else {
          c.drawImage(steel, -size * 0.5, -size * 0.547, size, size);
          c.save();
          c.globalAlpha *= metalBlend;
          c.drawImage(brass, -size * 0.5, -size * 0.547, size, size);
          c.restore();
        }
      };

      if (twinSplit > 0.002) {
        // ============================================================
        // STAGE 03 -> 04: SEAMLESS ORBITAL TWIN PARTING (ZERO COLOR SNAP)
        // Primary (currently selected) metal ALWAYS remains on top and glides
        // continuously from center; the companion metal emerges smoothly from
        // underneath along a counter-curved horological arc.
        // ============================================================
        const steelTarget = isPortrait
          ? {
              dx: -cw * 0.155,
              dy: -ch * 0.095,
              rot: -0.165,
              scale: 0.84,
              perpX: -cw * 0.04,
              perpY: ch * 0.035,
            }
          : {
              dx: -discRadius * 0.82,
              dy: -discRadius * 0.085,
              rot: -0.165,
              scale: 0.935,
              perpX: -discRadius * 0.06,
              perpY: -discRadius * 0.14,
            };

        const brassTarget = isPortrait
          ? {
              dx: cw * 0.155,
              dy: ch * 0.095,
              rot: 0.14,
              scale: 0.86,
              perpX: cw * 0.04,
              perpY: -ch * 0.035,
            }
          : {
              dx: discRadius * 0.75,
              dy: discRadius * 0.11,
              rot: 0.13,
              scale: 0.945,
              perpX: discRadius * 0.06,
              perpY: discRadius * 0.14,
            };

        const primaryTarget = isBrassPrimary ? brassTarget : steelTarget;
        const secondaryTarget = isBrassPrimary ? steelTarget : brassTarget;
        const primaryImg = isBrassPrimary ? brass : steel;
        const secondaryImg = isBrassPrimary ? steel : brass;
        const secondaryReverse = isBrassPrimary ? reverseSteel : reverseBrass;
        const secondaryRim: RimTone = isBrassPrimary ? "steel" : "brass";

        // Companion (secondary) medallion emerges smoothly from beneath primary
        const secX =
          baseCx +
          secondaryTarget.dx * twinSplit +
          secondaryTarget.perpX * twinLift;
        const secY =
          baseCy +
          secondaryTarget.dy * twinSplit +
          secondaryTarget.perpY * twinLift;
        const secScale = lerp(0.88, secondaryTarget.scale, twinSplit);
        const secAlpha = reduced ? 1 : smoothstep(0.015, 0.15, twinSplit);
        const secRot = reduced
          ? secondaryTarget.rot
          : lerp(
              secondaryTarget.rot > 0 ? 0.36 : -0.36,
              secondaryTarget.rot,
              twinSplit
            );
        const secYaw = reduced
          ? 0
          : (isBrassPrimary ? 0.38 : -0.38) * twinLift;

        // Primary (front) medallion stays continuously on top from p = 0.67 -> 1.0
        const priX =
          baseCx +
          primaryTarget.dx * twinSplit +
          primaryTarget.perpX * twinLift;
        const priY =
          baseCy +
          primaryTarget.dy * twinSplit +
          primaryTarget.perpY * twinLift;
        const priScale =
          lerp(1.0, primaryTarget.scale, twinSplit) +
          (reduced ? 0 : twinLift * 0.032);
        const priRot = primaryTarget.rot * twinSplit;
        const priYaw = reduced
          ? 0
          : (isBrassPrimary ? -0.24 : 0.24) * twinLift;

        // Subtle warm velvet light pool beneath the emerging companion medallion
        if (!reduced && secAlpha > 0.05) {
          drawWarmAmbientPool(
            ctx,
            secX,
            secY,
            discRadius * 1.4,
            0.09 * twinSplit,
            isBrassPrimary ? 0.25 : 0.85
          );
        }

        // Draw secondary FIRST (underneath), primary LAST (on top — zero color snap!)
        drawMedallion3D(ctx, {
          frontDraw: (c, size) => {
            c.drawImage(secondaryImg, -size * 0.5, -size * 0.547, size, size);
          },
          backImg: secondaryReverse,
          cx: secX,
          cy: secY,
          drawSize: drawSize * secScale,
          rollRad: secRot,
          yawRad: secYaw,
          elevation: reduced ? 0 : twinLift * 0.35,
          shadowOpacity: 0.94,
          rimTone: secondaryRim,
          sheenIntensity: reduced ? 0 : twinLift * 0.16,
          sheenPos: isBrassPrimary ? -0.4 + twinSplit * 0.9 : 0.4 - twinSplit * 0.9,
          alpha: secAlpha,
        });

        drawMedallion3D(ctx, {
          frontDraw: (c, size) => {
            c.drawImage(primaryImg, -size * 0.5, -size * 0.547, size, size);
          },
          backImg: activeReverseImg,
          cx: priX,
          cy: priY,
          drawSize: drawSize * priScale,
          rollRad: priRot,
          yawRad: priYaw,
          elevation: reduced ? 0 : twinLift * 0.52,
          shadowOpacity: 1.0,
          rimTone: activeRimTone,
          sheenIntensity:
            (reduced ? 0 : twinLift * 0.14) + metalSheenRef.current * 0.22,
          sheenPos: (twinSplit - 0.5) * 1.4,
          alpha: 1,
        });
      } else {
        // ============================================================
        // STAGE 01 -> 02 (PROOF) -> 03 (WEIGHTED 360° SOLID-METAL TURN)
        // ============================================================
        const introT = smoothstep(0.0, 0.33, p);
        const introRoll = reduced ? 0 : -0.22 * (1 - introT);
        const introYaw = reduced ? 0 : -0.26 * (1 - introT);

        // Full 360° horological coin turn across Stage 02 -> Stage 03 with a
        // subtle dwell around yaw = π so the engraved heart & name on the back
        // stay legible as the medallion turns in warm gallery light.
        const turnProgress = turnT + 0.068 * Math.sin(turnT * Math.PI * 2);
        const turnYaw = reduced ? 0 : turnProgress * Math.PI * 2;
        const turnRoll = reduced ? 0 : -0.14 * Math.sin(turnProgress * Math.PI * 2);
        const elevation = reduced ? 0 : warmTurnBloom;
        const liftScale = reduced ? 1 : 1 + elevation * 0.085;

        const yawRad = introYaw + turnYaw;
        const rollRad = introRoll + turnRoll;

        // Metal finish resolves cleanly while coin turns through its engraved reverse
        // (cos(yaw) < 0 around turnProgress = 0.5), or directly in reduced-motion mode.
        const showSolidEngraved = reduced ? p >= 0.5 : turnProgress >= 0.5;

        // Rim tone matches the warm champagne-gold proof edge as it turns away,
        // then transitions cleanly to the selected solid metal on the reverse.
        const rimTone: RimTone =
          !reduced && turnProgress < 0.25 ? "split" : activeRimTone;

        // Subtle split nudge if visitor explicitly toggles Steel / Brass on Stage 02
        const proofSplitShift = userToggledMetalRef.current
          ? lerp(-0.34, 0.34, metalBlend) * discRadius
          : 0;

        // Smooth warm catchlight riding across the turning coin or metal toggle
        const turnSheen = reduced
          ? 0
          : Math.sin(turnT * Math.PI) * 0.18 +
            Math.abs(Math.sin(turnYaw)) * 0.08;
        const toggleSheen = metalSheenRef.current * 0.28;

        drawMedallion3D(ctx, {
          frontDraw: (c, size, r) => {
            if (showSolidEngraved) {
              drawSelectedSolidFront(c, size);
              return;
            }

            // Stage 01 -> 02: Blank disc -> diagonal champagne etch sweep into Brass/Steel proof
            if (etchReveal < 0.999) {
              c.drawImage(blank, -size * 0.5, -size * 0.547, size, size);
            }

            if (etchReveal > 0.004) {
              const sweepX = -r * 1.4 + r * 2.8 * etchReveal;

              c.save();
              if (etchReveal < 0.999) {
                c.beginPath();
                c.moveTo(-size, -size);
                c.lineTo(sweepX + r * 0.24, -size);
                c.lineTo(sweepX - r * 0.24, size);
                c.lineTo(-size, size);
                c.closePath();
                c.clip();
              }

              // Left side Golden Brass
              c.save();
              c.beginPath();
              c.moveTo(-size, -size);
              c.lineTo(proofSplitShift + r * 0.22, -size);
              c.lineTo(proofSplitShift - r * 0.22, size);
              c.lineTo(-size, size);
              c.closePath();
              c.clip();
              c.drawImage(brass, -size * 0.5, -size * 0.547, size, size);
              c.restore();

              // Right side Stainless Steel
              c.save();
              c.beginPath();
              c.moveTo(proofSplitShift + r * 0.22, -size);
              c.lineTo(size, -size);
              c.lineTo(size, size);
              c.lineTo(proofSplitShift - r * 0.22, size);
              c.closePath();
              c.clip();
              c.drawImage(steel, -size * 0.5, -size * 0.547, size, size);
              c.restore();

              // Warm champagne laser/caliper scan beam during active 01 -> 02 etch sweep
              if (etchReveal > 0.02 && etchReveal < 0.98) {
                const beamAlpha = Math.sin(etchReveal * Math.PI) * 0.72;
                c.save();
                c.strokeStyle = `rgba(228, 206, 162, ${beamAlpha})`;
                c.lineWidth = Math.max(1.5, r * 0.013);
                c.beginPath();
                c.moveTo(sweepX + r * 0.24, -r * 1.05);
                c.lineTo(sweepX - r * 0.24, r * 1.05);
                c.stroke();
                c.restore();
              }

              c.restore();
            }
          },
          backImg: activeReverseImg,
          cx: baseCx,
          cy: baseCy - (reduced ? 0 : elevation * discRadius * 0.055),
          drawSize: drawSize * liftScale,
          rollRad,
          yawRad,
          elevation,
          shadowOpacity: 1.0,
          rimTone,
          sheenIntensity: turnSheen + toggleSheen,
          sheenPos:
            toggleSheen > 0.05
              ? (1 - metalSheenRef.current) * 2 - 1
              : Math.sin(turnYaw) * 0.85,
          alpha: 1,
        });

        // Calibrated champagne proofing guides around Stage 02 Studio Proof
        const guideOrbit = reduced
          ? 0
          : (1 - proofLinesDraw) * 0.22 - (1 - proofLinesFade) * 0.16;
        drawProofGuides(
          ctx,
          baseCx,
          baseCy,
          discRadius,
          proofLinesFade,
          proofLinesDraw,
          guideOrbit,
          photoTarget
        );
      }

      ctx.restore();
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
      loadDecoded("/salon/velvet-tray-base.jpg"),
      loadDecoded("/salon/medallion-blank.png"),
      loadDecoded("/salon/medallion-brass.png"),
      loadDecoded("/salon/medallion-steel.png"),
    ])
      .then(([base, blank, brass, steel]) => {
        if (cancelled) return;
        const serifFont = resolveSerifFont();
        const reverseBrass = createEngravedReverseCanvas(blank, "brass", serifFont);
        const reverseSteel = createEngravedReverseCanvas(blank, "steel", serifFont);
        const portraitPhoto = createPortraitPhotoCanvas(base);
        const portraitVelvet = createPortraitVelvetCanvas(base);
        imgsRef.current = {
          base,
          blank,
          reverseBrass,
          reverseSteel,
          brass,
          steel,
          portraitPhoto,
          portraitVelvet,
        };
        layersLoaded = true;
        // Synchronously paint the initial frame BEFORE revealing the canvas so
        // the swap from FallbackPlate to StageCanvas is pixel-identical.
        const stillAnimating = paintCurrentFrame();
        setCanvasReady(true);
        if (stillAnimating) {
          wakeLoop();
        }

        // Re-engrave both reverse canvases once self-hosted Inria Serif finishes loading
        if (typeof document !== "undefined" && document.fonts?.ready) {
          document.fonts.ready
            .then(() => {
              if (cancelled) return;
              const loadedSerif = resolveSerifFont();
              imgsRef.current = {
                ...imgsRef.current,
                reverseBrass: createEngravedReverseCanvas(blank, "brass", loadedSerif),
                reverseSteel: createEngravedReverseCanvas(blank, "steel", loadedSerif),
              };
              const needsMore = paintCurrentFrame();
              if (needsMore) wakeLoop();
            })
            .catch(() => {});
        }
      })
      .catch(() => {
        // Keep FallbackPlate cleanly visible if any layer fails to load.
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

  const handleStageSelect = useCallback((stage: StageKey, progress: number) => {
    manualOverrideRef.current = progress;
    manualScrollYRef.current =
      typeof window !== "undefined" ? window.scrollY : 0;
    targetPRef.current = progress;
    setActiveStage(stage);
    wakeLoopRef.current();
  }, []);

  const handleStageKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
      let nextIndex = -1;
      if (e.key === "ArrowDown" || e.key === "ArrowRight") {
        nextIndex = (index + 1) % STAGES.length;
      } else if (e.key === "ArrowUp" || e.key === "ArrowLeft") {
        nextIndex = (index - 1 + STAGES.length) % STAGES.length;
      } else if (e.key === "Home") {
        nextIndex = 0;
      } else if (e.key === "End") {
        nextIndex = STAGES.length - 1;
      }
      if (nextIndex === -1) return;
      e.preventDefault();
      const target = STAGES[nextIndex];
      handleStageSelect(target.key, target.progress);
      const tablist = e.currentTarget.closest('[role="tablist"]');
      const buttons =
        tablist?.querySelectorAll<HTMLButtonElement>('[role="tab"]');
      buttons?.[nextIndex]?.focus();
    },
    [handleStageSelect]
  );

  const activeKeepsake =
    KEEPSAKES.find((item) => item.slug === selectedSlug) ?? KEEPSAKES[0];
  const metalLabel =
    selectedMetal === "steel" ? "Stainless steel" : "Golden brass";
  const commissionHref = `/shop/${selectedSlug}?metal=${encodeURIComponent(metalLabel)}#upload`;

  return (
    <HeroRunway ref={runwayRef} aria-label={t("eyebrow")}>
      <StickyStage ref={stageRef}>
        <VisualLayer>
          <FallbackPicture>
            <source
              media="(max-width: 720px)"
              srcSet="/salon/seq-02-proof-mobile.jpg"
            />
            <FallbackPlate
              src="/salon/seq-02-proof.jpg"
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

        <BottomScrim aria-hidden="true" />

        <ChapterRailWrap>
          <ChapterRail role="tablist" aria-label="Atelier crafting stages">
            <ChapterProgress ref={progressBarRef} aria-hidden="true" />
            {STAGES.map((stage, index) => {
              const isActive = activeStage === stage.key;
              return (
                <ChapterBtn
                  key={stage.key}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  tabIndex={isActive ? 0 : -1}
                  $active={isActive}
                  onClick={() => handleStageSelect(stage.key, stage.progress)}
                  onKeyDown={(e) => handleStageKeyDown(e, index)}
                >
                  <ChapterNum $active={isActive}>
                    {t(`stages.${stage.key}.num`)}
                  </ChapterNum>
                  <ChapterLabel $active={isActive}>
                    {t(`stages.${stage.key}.label`)}
                  </ChapterLabel>
                </ChapterBtn>
              );
            })}
          </ChapterRail>
          <ChapterCaptionBand aria-live="polite">
            <ChapterCaptionText key={activeStage}>
              {t(`stages.${activeStage}.caption`)}
            </ChapterCaptionText>
          </ChapterCaptionBand>
        </ChapterRailWrap>

        <LowerOverlay>
          <HeadlineRow $mobileHidden={mobileDockOpen}>
            <Headline ref={headlineRef}>
              {t("titleLine1")}
              <br />
              <em>{t("titleLine2")}</em>
            </Headline>
            <ScrollHint href="#shop" $dim={activeStage === "heirloom"}>
              <span>{t("scrollHint")}</span>
              <ArrowDownIcon size={13} />
            </ScrollHint>
            <MobileScrollCue
              $hidden={activeStage === "engraving" || activeStage === "heirloom"}
              aria-hidden="true"
            >
              <span>{t("scrollHint")}</span>
              <ArrowDownIcon size={12} />
            </MobileScrollCue>
          </HeadlineRow>

          <CommissionDock id="hero-commission-options" $mobileOpen={mobileDockOpen}>
            <KeepsakeRow role="group" aria-label={t("dock.keepsakeAria")}>
              {KEEPSAKES.map((item) => {
                const isSelected = selectedSlug === item.slug;
                return (
                  <KeepsakeTab
                    key={item.slug}
                    type="button"
                    $active={isSelected}
                    aria-pressed={isSelected}
                    onClick={() => setSelectedSlug(item.slug)}
                  >
                    <span>{t(`dock.${item.shortKey}`)}</span>
                    <TabPrice>${item.price}</TabPrice>
                  </KeepsakeTab>
                );
              })}
            </KeepsakeRow>

            <BarDivider aria-hidden="true" />

            <DockControls>
              <UnderlineGroup role="group" aria-label={t("dock.metalAria")}>
                <UnderlineBtn
                  type="button"
                  $active={selectedMetal === "steel"}
                  aria-pressed={selectedMetal === "steel"}
                  onClick={() => handleMetalChange("steel")}
                >
                  <MetalDot $metal="steel" aria-hidden="true" />
                  <span>{t("dock.steel")}</span>
                </UnderlineBtn>
                <UnderlineBtn
                  type="button"
                  $active={selectedMetal === "brass"}
                  aria-pressed={selectedMetal === "brass"}
                  onClick={() => handleMetalChange("brass")}
                >
                  <MetalDot $metal="brass" aria-hidden="true" />
                  <span>{t("dock.brass")}</span>
                </UnderlineBtn>
              </UnderlineGroup>

              <BarDivider aria-hidden="true" />

              <UnderlineGroup role="group" aria-label={t("dock.modeAria")}>
                <UnderlineBtn
                  type="button"
                  $active={designMode === "preview"}
                  aria-pressed={designMode === "preview"}
                  onClick={() => setDesignMode("preview")}
                >
                  {t("dock.designWithUs")}
                </UnderlineBtn>
                <UnderlineBtn
                  type="button"
                  $active={designMode === "skip"}
                  aria-pressed={designMode === "skip"}
                  onClick={() => setDesignMode("skip")}
                >
                  {t("dock.leaveItToUs")}
                </UnderlineBtn>
              </UnderlineGroup>

              <DesktopCtaSlot>
                <UploadCta
                  href={commissionHref}
                  onClick={() => setDesignMode(designMode)}
                >
                  <span>{t("ctaPrimary")}</span>
                  <ArrowRightIcon size={14} />
                </UploadCta>
              </DesktopCtaSlot>
            </DockControls>
          </CommissionDock>

          <MobileActionBar>
            <MobileOptionsBtn
              type="button"
              $open={mobileDockOpen}
              aria-expanded={mobileDockOpen}
              aria-controls="hero-commission-options"
              aria-label={t("dock.keepsakeAria")}
              onClick={() => setMobileDockOpen((prev) => !prev)}
            >
              <MetalDot $metal={selectedMetal} aria-hidden="true" />
              <span>{t(`dock.${activeKeepsake.shortKey}`)}</span>
              <TabPrice>${activeKeepsake.price}</TabPrice>
              <ChevronWrap $open={mobileDockOpen} aria-hidden="true">
                <ChevronDownIcon size={13} />
              </ChevronWrap>
            </MobileOptionsBtn>

            <MobileUploadCta
              href={commissionHref}
              onClick={() => setDesignMode(designMode)}
            >
              <span>{t("ctaPrimary")}</span>
              <ArrowRightIcon size={14} />
            </MobileUploadCta>
          </MobileActionBar>
        </LowerOverlay>

        <CollectionBar href="#shop">
          <span>{t("collectionIndex")}</span>
        </CollectionBar>
      </StickyStage>
    </HeroRunway>
  );
}
