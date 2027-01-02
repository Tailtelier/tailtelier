"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import styled from "@emotion/styled";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import {
  ATELIER_KEEPSAKE_IMAGES,
  METAL_QUERY_LABELS,
  useAtelierShowcase,
  type MetalKey,
} from "@/components/context/AtelierShowcaseContext";
import { AtelierMetalToggle } from "@/components/AtelierMetalToggle";
import { ArrowDownIcon, ArrowRightIcon } from "@/components/ui/Icons";
import { salon } from "./salonTokens";

type CraftPhaseKey = "engrave" | "cut" | "polish";
type KeepsakeSlug = "collar-tags" | "keychains" | "necklaces" | "bracelets";

const CRAFT_PHASES: {
  key: CraftPhaseKey;
  scrollTarget: number;
  frameStart: number;
  frameEnd: number;
}[] = [
  { key: "engrave", scrollTarget: 0.14, frameStart: 0, frameEnd: 13 },
  { key: "cut", scrollTarget: 0.34, frameStart: 14, frameEnd: 25 },
  { key: "polish", scrollTarget: 0.52, frameStart: 26, frameEnd: 35 },
];

type KeepsakeSpec = {
  slug: KeepsakeSlug;
  num: string;
  price: number;
  aspect: number; // width / height
  baseWidthDesktop: number;
  baseWidthMobile: number;
  focusScaleDesktop: number;
  focusScaleMobile: number;
  // Resting constellation position (% of stage width/height)
  restDesktop: { x: number; y: number };
  focusDesktop: { x: number; y: number };
  // Curved Bezier control point (% of stage) for graceful forking from center
  ctrlDesktop: { x: number; y: number };
  restMobile: { x: number; y: number };
  focusMobile: { x: number; y: number };
  ctrlMobile: { x: number; y: number };
  forkDelay: number;
  // Hairline pin offset relative to piece center (% of piece box)
  pinOffset: { x: number; y: number; align: "left" | "right" };
};

const KEEPSAKES: readonly KeepsakeSpec[] = [
  {
    slug: "collar-tags",
    num: "01",
    price: 49,
    aspect: 1,
    baseWidthDesktop: 150,
    baseWidthMobile: 108,
    focusScaleDesktop: 1.72,
    focusScaleMobile: 1.6,
    restDesktop: { x: 40, y: 42 },
    focusDesktop: { x: 47, y: 45 },
    ctrlDesktop: { x: 46, y: 38 },
    restMobile: { x: 25, y: 30 },
    focusMobile: { x: 50, y: 38 },
    ctrlMobile: { x: 34, y: 34 },
    forkDelay: 0,
    pinOffset: { x: 4, y: 24, align: "left" },
  },
  {
    slug: "keychains",
    num: "02",
    price: 44,
    aspect: 768 / 960,
    baseWidthDesktop: 148,
    baseWidthMobile: 100,
    focusScaleDesktop: 1.64,
    focusScaleMobile: 1.56,
    restDesktop: { x: 61, y: 25 },
    focusDesktop: { x: 58, y: 43 },
    ctrlDesktop: { x: 59, y: 34 },
    restMobile: { x: 75, y: 29 },
    focusMobile: { x: 50, y: 38 },
    ctrlMobile: { x: 64, y: 32 },
    forkDelay: 0.06,
    pinOffset: { x: 96, y: 66, align: "right" },
  },
  {
    slug: "necklaces",
    num: "03",
    price: 69,
    aspect: 768 / 960,
    baseWidthDesktop: 156,
    baseWidthMobile: 106,
    focusScaleDesktop: 1.62,
    focusScaleMobile: 1.54,
    restDesktop: { x: 77, y: 48 },
    focusDesktop: { x: 69, y: 47 },
    ctrlDesktop: { x: 70, y: 36 },
    restMobile: { x: 25, y: 52 },
    focusMobile: { x: 50, y: 38 },
    ctrlMobile: { x: 32, y: 48 },
    forkDelay: 0.11,
    pinOffset: { x: 94, y: 74, align: "right" },
  },
  {
    slug: "bracelets",
    num: "04",
    price: 59,
    aspect: 840 / 640,
    baseWidthDesktop: 202,
    baseWidthMobile: 136,
    focusScaleDesktop: 1.64,
    focusScaleMobile: 1.52,
    restDesktop: { x: 57, y: 75 },
    focusDesktop: { x: 56, y: 54 },
    ctrlDesktop: { x: 61, y: 63 },
    restMobile: { x: 73, y: 52 },
    focusMobile: { x: 50, y: 39 },
    ctrlMobile: { x: 68, y: 48 },
    forkDelay: 0.15,
    pinOffset: { x: 94, y: 58, align: "right" },
  },
] as const;

const SPRITE_COLS = 6;
const SPRITE_FRAME = 448;
const TOTAL_CRAFT_FRAMES = 36;

// Scroll timeline thresholds along [0, 1]
const P_CRAFT_END = 0.56;
const P_FORK_START = 0.56;
const P_FORK_END = 0.78;

const tablet = "@media (max-width: 1120px)";
const mobile = "@media (max-width: 720px)";

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function easeOutCubic(t: number): number {
  const c = clamp01(t);
  return 1 - (1 - c) * (1 - c) * (1 - c);
}

function quadBezier(p0: number, p1: number, p2: number, t: number): number {
  const u = 1 - t;
  return u * u * p0 + 2 * u * t * p1 + t * t * p2;
}

// ---------------------------------------------------------------------------
// Styled primitives (strictly preserving :root salon tokens & fonts)
// ---------------------------------------------------------------------------
const HeroRunway = styled.section`
  position: relative;
  height: calc(clamp(620px, calc(100svh - 56px), 940px) + 2300px);
  background: ${salon.bg};

  ${mobile} {
    height: calc(calc(100svh - 56px) + 1750px);
  }

  @media (prefers-reduced-motion: reduce) {
    height: auto;
  }
`;

const StickyStage = styled.div`
  position: sticky;
  top: 56px;
  height: clamp(620px, calc(100svh - 56px), 940px);
  width: 100%;
  overflow: hidden;
  background: radial-gradient(
      ellipse 68% 64% at 54% 46%,
      ${salon.bgElevated} 0%,
      ${salon.bg} 66%,
      #f1eadf 100%
    );
  border-bottom: 1px solid ${salon.line};

  ${mobile} {
    height: calc(100svh - 56px);
    min-height: 580px;
    max-height: none;
    background: radial-gradient(
      ellipse 88% 58% at 50% 40%,
      ${salon.bgElevated} 0%,
      ${salon.bg} 72%,
      #f1eadf 100%
    );
  }

  @media (prefers-reduced-motion: reduce) {
    position: relative;
    top: 0;
    height: clamp(640px, calc(100svh - 56px), 860px);

    ${mobile} {
      height: auto;
      min-height: 680px;
      padding-bottom: 24px;
    }
  }
`;

const AtelierHairlineGrid = styled.div`
  position: absolute;
  inset: 0;
  pointer-events: none;
  z-index: 1;

  &::before {
    content: "";
    position: absolute;
    left: 54%;
    top: 12%;
    bottom: 12%;
    width: 1px;
    background: linear-gradient(
      180deg,
      rgba(230, 221, 207, 0) 0%,
      rgba(212, 198, 178, 0.36) 22%,
      rgba(212, 198, 178, 0.36) 78%,
      rgba(230, 221, 207, 0) 100%
    );
    opacity: 0.45;
  }

  &::after {
    content: "";
    position: absolute;
    top: 47%;
    left: 14%;
    right: 14%;
    height: 1px;
    background: linear-gradient(
      90deg,
      rgba(230, 221, 207, 0) 0%,
      rgba(212, 198, 178, 0.32) 22%,
      rgba(212, 198, 178, 0.32) 78%,
      rgba(230, 221, 207, 0) 100%
    );
    opacity: 0.45;
  }

  ${mobile} {
    &::before {
      left: 50%;
    }
    &::after {
      top: 38%;
    }
  }
`;

const StageHeader = styled.div`
  position: absolute;
  top: 26px;
  left: 28px;
  z-index: 14;
  max-width: 480px;
  pointer-events: none;

  ${tablet} {
    top: 22px;
    left: 22px;
    max-width: 390px;
  }

  ${mobile} {
    top: 48px;
    left: 18px;
    right: 18px;
    max-width: none;
  }
`;

const StageHeading = styled.h1`
  font-family: ${salon.serif};
  font-weight: 400;
  font-size: clamp(1.95rem, 2.95vw, 2.8rem);
  line-height: 1.06;
  letter-spacing: -0.02em;
  color: ${salon.ink};
  text-wrap: balance;

  em {
    font-family: ${salon.serif};
    font-style: italic;
    font-weight: 400;
    color: ${salon.accent};
  }

  ${mobile} {
    font-size: clamp(1.48rem, 6vw, 1.85rem);
    line-height: 1.08;
  }
`;

const CraftStageWrap = styled.div`
  position: absolute;
  inset: 0;
  z-index: 4;
  pointer-events: none;
  will-change: opacity, transform;
`;

const CraftAnchor = styled.div`
  position: absolute;
  left: 54%;
  top: 47%;
  transform: translate(-50%, -50%);
  width: clamp(248px, min(36vw, 50vh), 400px);
  height: clamp(248px, min(36vw, 50vh), 400px);

  ${tablet} {
    left: 52%;
    width: clamp(230px, min(40vw, 46vh), 360px);
    height: clamp(230px, min(40vw, 46vh), 360px);
  }

  ${mobile} {
    left: 50%;
    top: 40%;
    width: min(64vw, 250px);
    height: min(64vw, 250px);
  }
`;

const CraftShadow = styled.div`
  position: absolute;
  inset: 14% 12% 4% 12%;
  border-radius: 50%;
  background: radial-gradient(
    circle at 50% 54%,
    rgba(43, 38, 32, 0.2) 0%,
    rgba(43, 38, 32, 0.08) 48%,
    rgba(43, 38, 32, 0) 74%
  );
  transform: translateY(14px);
  pointer-events: none;
`;

const CraftPoster = styled("img", {
  shouldForwardProp: (prop) => prop !== "$hidden",
})<{ $hidden: boolean }>`
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: contain;
  display: block;
  opacity: ${(p) => (p.$hidden ? 0 : 1)};
  user-select: none;
  pointer-events: none;
`;

const CraftCanvas = styled("canvas", {
  shouldForwardProp: (prop) => prop !== "$ready",
})<{ $ready: boolean }>`
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  display: block;
  opacity: ${(p) => (p.$ready ? 1 : 0)};
`;

const ForkPathsSvg = styled.svg`
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  z-index: 3;
  pointer-events: none;
`;

const PiecesLayer = styled.div`
  position: absolute;
  inset: 0;
  z-index: 6;
  pointer-events: none;
`;

const PieceSlot = styled("div", {
  shouldForwardProp: (prop) =>
    prop !== "$selected" && prop !== "$interactive" && prop !== "$dimmed",
})<{ $selected: boolean; $interactive: boolean; $dimmed: boolean }>`
  position: absolute;
  left: 0;
  top: 0;
  z-index: ${(p) => (p.$selected ? 12 : 7)};
  pointer-events: ${(p) => (p.$interactive ? "auto" : "none")};
  will-change: transform, opacity;
  transition: ${(p) =>
    p.$interactive
      ? "transform 520ms cubic-bezier(0.16, 1, 0.3, 1), opacity 380ms cubic-bezier(0.16, 1, 0.3, 1), filter 380ms ease"
      : "none"};

  @media (prefers-reduced-motion: reduce) {
    transition: opacity 220ms ease;
  }
`;

const PieceButton = styled("button", {
  shouldForwardProp: (prop) => prop !== "$selected" && prop !== "$dimmed",
})<{ $selected: boolean; $dimmed: boolean }>`
  position: relative;
  display: block;
  width: 100%;
  height: 100%;
  padding: 0;
  margin: 0;
  border: 0;
  background: transparent;
  cursor: pointer;
  transform-style: preserve-3d;
  opacity: ${(p) => (p.$dimmed ? 0.44 : 1)};
  filter: ${(p) =>
    p.$selected
      ? "drop-shadow(0 22px 26px rgba(43, 38, 32, 0.18))"
      : p.$dimmed
        ? "saturate(0.84) drop-shadow(0 10px 14px rgba(43, 38, 32, 0.1))"
        : "drop-shadow(0 14px 18px rgba(43, 38, 32, 0.13))"};
  transition: opacity 320ms cubic-bezier(0.16, 1, 0.3, 1),
    filter 360ms cubic-bezier(0.16, 1, 0.3, 1);

  &:hover {
    opacity: ${(p) => (p.$dimmed ? 0.84 : 1)};
    filter: ${(p) =>
      p.$selected
        ? "drop-shadow(0 24px 28px rgba(43, 38, 32, 0.2))"
        : "drop-shadow(0 16px 20px rgba(43, 38, 32, 0.15))"};
  }

  &:focus-visible {
    outline: 2px solid ${salon.accent};
    outline-offset: 6px;
    border-radius: ${salon.radius};
  }

  @media (prefers-reduced-motion: reduce) {
    transition: opacity 180ms ease;
  }
`;

const CoinFlipStage = styled.div`
  position: relative;
  width: 100%;
  height: 100%;
  perspective: 1100px;
`;

const CoinFlipInner = styled("div", {
  shouldForwardProp: (prop) => prop !== "$flipped",
})<{ $flipped: boolean }>`
  position: relative;
  width: 100%;
  height: 100%;
  transform-style: preserve-3d;
  transform: rotateY(${(p) => (p.$flipped ? "180deg" : "0deg")});
  transition: transform 620ms cubic-bezier(0.16, 1, 0.3, 1);

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`;

const CoinFace = styled("div", {
  shouldForwardProp: (prop) => prop !== "$back",
})<{ $back?: boolean }>`
  position: absolute;
  inset: 0;
  backface-visibility: hidden;
  -webkit-backface-visibility: hidden;
  transform: ${(p) => (p.$back ? "rotateY(180deg)" : "none")};
`;

const PieceImg = styled.img`
  width: 100%;
  height: 100%;
  object-fit: contain;
  display: block;
  user-select: none;
  pointer-events: none;
`;

// Whisper-quiet hairline pin replacing oversized hotspot circles;
// counter-scaled by --pin-inv-scale so pins stay razor-delicate even on 1.7x selected pieces.
const HairlinePin = styled("span", {
  shouldForwardProp: (prop) =>
    prop !== "$active" &&
    prop !== "$visible" &&
    prop !== "$x" &&
    prop !== "$y" &&
    prop !== "$align",
})<{
  $active: boolean;
  $visible: boolean;
  $x: number;
  $y: number;
  $align: "left" | "right";
}>`
  position: absolute;
  left: ${(p) => `${p.$x}%`};
  top: ${(p) => `${p.$y}%`};
  transform: ${(p) =>
    p.$align === "left"
      ? "translate(calc(-100% + 4px), -50%) scale(var(--pin-inv-scale, 1))"
      : "translate(-4px, -50%) scale(var(--pin-inv-scale, 1))"};
  transform-origin: ${(p) => (p.$align === "left" ? "right center" : "left center")};
  display: inline-flex;
  flex-direction: ${(p) => (p.$align === "left" ? "row-reverse" : "row")};
  align-items: center;
  gap: 0;
  opacity: ${(p) => (p.$visible ? 1 : 0)};
  pointer-events: none;
  transition: opacity 280ms ease;

  ${mobile} {
    display: none;
  }
`;

const PinDot = styled("span", {
  shouldForwardProp: (prop) => prop !== "$active",
})<{ $active: boolean }>`
  position: relative;
  width: ${(p) => (p.$active ? "5px" : "4px")};
  height: ${(p) => (p.$active ? "5px" : "4px")};
  border-radius: 50%;
  background: ${(p) => (p.$active ? salon.accent : salon.gold)};
  flex-shrink: 0;
  transition: background 220ms ease, transform 220ms ease;

  &::after {
    content: "";
    position: absolute;
    inset: -4px;
    border-radius: 50%;
    border: 1px solid
      ${(p) =>
        p.$active ? "rgba(138, 109, 63, 0.56)" : "rgba(176, 141, 87, 0.28)"};
    transform: scale(${(p) => (p.$active ? 1 : 0.72)});
    opacity: ${(p) => (p.$active ? 1 : 0)};
    transition: transform 240ms cubic-bezier(0.16, 1, 0.3, 1), opacity 220ms ease;
  }
`;

const PinStem = styled("span", {
  shouldForwardProp: (prop) => prop !== "$active",
})<{ $active: boolean }>`
  display: block;
  width: ${(p) => (p.$active ? "22px" : "15px")};
  height: 1px;
  background: ${(p) =>
    p.$active ? "rgba(138, 109, 63, 0.72)" : "rgba(176, 141, 87, 0.45)"};
  transition: width 240ms cubic-bezier(0.16, 1, 0.3, 1), background 220ms ease;
`;

const PinNum = styled("span", {
  shouldForwardProp: (prop) => prop !== "$active" && prop !== "$align",
})<{ $active: boolean; $align: "left" | "right" }>`
  margin: ${(p) => (p.$align === "left" ? "0 6px 0 0" : "0 0 0 6px")};
  font-family: ${salon.mono};
  font-size: 0.68rem;
  font-weight: 500;
  letter-spacing: 0.12em;
  font-variant-numeric: tabular-nums;
  color: ${(p) => (p.$active ? salon.ink : salon.inkMuted)};
  transition: color 200ms ease;
`;

// ---------------------------------------------------------------------------
// Right-side Minimal Hairline Rail (Craft 01–03 -> Keepsake 01–04)
// ---------------------------------------------------------------------------
const RightRailShell = styled.div`
  position: absolute;
  right: 28px;
  top: 48%;
  transform: translateY(-50%);
  z-index: 15;
  display: flex;
  flex-direction: column;
  align-items: flex-end;

  ${tablet} {
    right: 20px;
  }

  ${mobile} {
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    transform: none;
    align-items: stretch;
    background: rgba(255, 253, 249, 0.9);
    backdrop-filter: blur(12px);
    border-bottom: 1px solid ${salon.line};
  }
`;

const RailList = styled("div", {
  shouldForwardProp: (prop) => prop !== "$active",
})<{ $active: boolean }>`
  position: relative;
  display: ${(p) => (p.$active ? "flex" : "none")};
  flex-direction: column;
  align-items: flex-end;
  gap: 28px;
  padding: 6px 20px 6px 0;

  &::before {
    content: "";
    position: absolute;
    right: 4px;
    top: 10px;
    bottom: 10px;
    width: 1px;
    background: ${salon.lineStrong};
  }

  ${mobile} {
    flex-direction: row;
    align-items: center;
    justify-content: space-between;
    gap: 4px;
    padding: 0 12px;
    height: 40px;

    &::before {
      display: none;
    }
  }
`;

const HairlineProgressRule = styled.span`
  position: absolute;
  right: 4px;
  top: 10px;
  bottom: 10px;
  width: 1px;
  background: ${salon.accent};
  transform-origin: top center;
  transform: scaleY(var(--craft-p, 0));
  pointer-events: none;

  ${mobile} {
    left: 0;
    right: 0;
    top: auto;
    bottom: 0;
    width: auto;
    height: 1.5px;
    transform-origin: left center;
    transform: scaleX(var(--craft-p, 0));
  }
`;

const CraftStepBtn = styled("button", {
  shouldForwardProp: (prop) => prop !== "$active",
})<{ $active: boolean }>`
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  background: none;
  border: 0;
  padding: 3px 0;
  cursor: pointer;
  font-family: ${salon.mono};
  font-size: 0.7rem;
  font-weight: 500;
  letter-spacing: 0.14em;
  font-variant-numeric: tabular-nums;
  color: ${(p) => (p.$active ? salon.ink : salon.inkMuted)};
  transition: color 200ms ease;
  white-space: nowrap;

  &:hover {
    color: ${salon.ink};
  }

  &:focus-visible {
    outline: 2px solid ${salon.accent};
    outline-offset: 4px;
    border-radius: 3px;
  }

  &::after {
    content: "";
    position: absolute;
    right: -19px;
    top: 50%;
    transform: translateY(-50%);
    width: ${(p) => (p.$active ? "7px" : "4px")};
    height: ${(p) => (p.$active ? "7px" : "4px")};
    border-radius: 50%;
    background: ${(p) => (p.$active ? salon.accent : salon.lineStrong)};
    box-shadow: ${(p) =>
      p.$active ? `0 0 0 3px rgba(176, 141, 87, 0.2)` : "none"};
    transition: background 200ms ease, width 200ms ease, height 200ms ease;
  }

  ${mobile} {
    flex: 1;
    justify-content: center;
    font-size: 0.64rem;
    letter-spacing: 0.1em;
    min-height: 40px;

    &::after {
      display: none;
    }
  }
`;

const CraftStepNum = styled("span", {
  shouldForwardProp: (prop) => prop !== "$active",
})<{ $active: boolean }>`
  color: ${(p) => (p.$active ? salon.accent : "inherit")};
`;

const KeepsakeRailBtn = styled("button", {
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
  transition: color 200ms ease;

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
    right: -19px;
    top: 50%;
    transform: translateY(-50%);
    width: ${(p) => (p.$active ? "7px" : "4px")};
    height: ${(p) => (p.$active ? "7px" : "4px")};
    border-radius: 50%;
    background: ${(p) => (p.$active ? salon.accent : salon.lineStrong)};
    box-shadow: ${(p) =>
      p.$active ? `0 0 0 3px rgba(176, 141, 87, 0.2)` : "none"};
    transition: background 200ms ease, width 200ms ease, height 200ms ease;
  }

  ${mobile} {
    flex: 1;
    flex-direction: row;
    align-items: center;
    justify-content: center;
    gap: 5px;
    min-height: 40px;
    text-align: center;

    &::after {
      display: none;
    }
  }
`;

const RailMetaRow = styled.span`
  display: inline-flex;
  align-items: baseline;
  gap: 7px;
  font-family: ${salon.mono};
  font-size: 0.68rem;
  letter-spacing: 0.1em;
  font-variant-numeric: tabular-nums;
`;

const RailNum = styled("span", {
  shouldForwardProp: (prop) => prop !== "$active",
})<{ $active: boolean }>`
  color: ${(p) => (p.$active ? salon.accent : salon.inkMuted)};
`;

const RailPrice = styled.span`
  color: ${salon.inkMuted};

  ${mobile} {
    display: none;
  }
`;

const RailPieceName = styled("span", {
  shouldForwardProp: (prop) => prop !== "$active",
})<{ $active: boolean }>`
  font-family: ${salon.sans};
  font-size: 0.8rem;
  font-weight: ${(p) => (p.$active ? 600 : 400)};
  white-space: nowrap;

  ${mobile} {
    font-size: 0.69rem;
  }
`;

// ---------------------------------------------------------------------------
// Floating Bottom-Left Card (synced with craft phase OR selected keepsake)
// ---------------------------------------------------------------------------
const FloatingCard = styled.aside`
  position: absolute;
  left: 28px;
  bottom: 66px;
  z-index: 15;
  width: 326px;
  max-width: calc(100vw - 64px);
  padding: 18px 20px 18px;
  background: rgba(255, 253, 249, 0.92);
  backdrop-filter: blur(16px);
  border: 1px solid ${salon.lineStrong};
  border-radius: ${salon.radius};
  box-shadow: ${salon.shadowSm};
  display: flex;
  flex-direction: column;
  gap: 12px;

  ${tablet} {
    left: 22px;
    bottom: 64px;
    width: 304px;
    padding: 15px 16px;
  }

  ${mobile} {
    left: 14px;
    right: 14px;
    bottom: 48px;
    width: auto;
    max-width: none;
    padding: 13px 14px;
    gap: 9px;
  }
`;

const CardTopRow = styled.div`
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 10px;
`;

const CardIndex = styled.span`
  font-family: ${salon.mono};
  font-size: 0.7rem;
  font-weight: 500;
  letter-spacing: 0.12em;
  color: ${salon.accent};
  font-variant-numeric: tabular-nums;
`;

const CardPrice = styled.span`
  font-family: ${salon.mono};
  font-size: 0.82rem;
  font-weight: 500;
  color: ${salon.ink};
  font-variant-numeric: tabular-nums;
`;

const CardTitle = styled.h2`
  font-family: ${salon.serif};
  font-weight: 400;
  font-size: 1.42rem;
  line-height: 1.1;
  color: ${salon.ink};

  ${mobile} {
    font-size: 1.2rem;
  }
`;

const CardNote = styled.p`
  font-family: ${salon.sans};
  font-size: 0.84rem;
  line-height: 1.5;
  color: ${salon.inkSoft};

  ${mobile} {
    font-size: 0.79rem;
    line-height: 1.42;
  }
`;

const CardControlRow = styled.div`
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  padding-top: 2px;
`;

const SideToggleGroup = styled.div`
  display: inline-flex;
  align-items: center;
  background: ${salon.bg};
  border: 1px solid ${salon.lineStrong};
  border-radius: 999px;
  padding: 2px;
  gap: 2px;
`;

const SideBtn = styled("button", {
  shouldForwardProp: (prop) => prop !== "$active",
})<{ $active: boolean }>`
  border: 1px solid ${(p) => (p.$active ? salon.lineStrong : "transparent")};
  border-radius: 999px;
  padding: 4px 10px;
  background: ${(p) => (p.$active ? salon.bgElevated : "transparent")};
  color: ${(p) => (p.$active ? salon.ink : salon.inkSoft)};
  font-family: ${salon.sans};
  font-size: 0.73rem;
  font-weight: ${(p) => (p.$active ? 600 : 400)};
  cursor: pointer;
  white-space: nowrap;
  transition: background 160ms ease, color 160ms ease, border-color 160ms ease;

  &:hover {
    color: ${salon.ink};
  }

  &:focus-visible {
    outline: 2px solid ${salon.accent};
    outline-offset: 2px;
  }
`;

const CardActionRow = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding-top: 10px;
  border-top: 1px solid ${salon.line};
`;

const PrimaryCta = styled(Link)`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  padding: 9px 18px;
  border-radius: 999px;
  background: ${salon.btnBg};
  color: ${salon.btnInk};
  font-family: ${salon.sans};
  font-size: 0.82rem;
  font-weight: 600;
  letter-spacing: 0.01em;
  text-decoration: none;
  white-space: nowrap;
  transition: background 180ms ease, transform 160ms ease, box-shadow 180ms ease;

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
    transition: background 180ms ease;
    &:hover,
    &:active {
      transform: none;
    }
  }
`;

const QuietScrollBtn = styled.button`
  display: inline-flex;
  align-items: center;
  gap: 5px;
  background: none;
  border: 0;
  padding: 4px 2px;
  font-family: ${salon.sans};
  font-size: 0.78rem;
  color: ${salon.inkSoft};
  cursor: pointer;
  white-space: nowrap;
  transition: color 160ms ease;

  &:hover {
    color: ${salon.ink};
  }

  &:focus-visible {
    outline: 2px solid ${salon.accent};
    outline-offset: 3px;
    border-radius: 4px;
  }
`;

const BottomHint = styled("div", {
  shouldForwardProp: (prop) => prop !== "$hidden",
})<{ $hidden: boolean }>`
  position: absolute;
  right: 28px;
  bottom: 66px;
  z-index: 12;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-family: ${salon.sans};
  font-size: 0.77rem;
  color: ${salon.inkSoft};
  opacity: ${(p) => (p.$hidden ? 0 : 0.88)};
  pointer-events: none;
  transition: opacity 280ms ease;

  ${tablet} {
    right: 20px;
  }

  ${mobile} {
    display: none;
  }
`;

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------
export function Hero() {
  const t = useTranslations("hero.atelier");
  const { metal } = useAtelierShowcase();

  const [reducedMotion, setReducedMotion] = useState(false);
  const [phase, setPhase] = useState<CraftPhaseKey>("engrave");
  const [interactiveMode, setInteractiveMode] = useState(false);
  const [selectedSlug, setSelectedSlug] = useState<KeepsakeSlug>("collar-tags");
  const [tagSide, setTagSide] = useState<"front" | "reverse">("front");
  const [canvasReady, setCanvasReady] = useState(false);
  const [stageDims, setStageDims] = useState({ w: 1280, h: 720 });

  const runwayRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const craftWrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const progressRuleRef = useRef<HTMLSpanElement>(null);
  const forkSvgRef = useRef<SVGSVGElement>(null);
  const pieceRefs = useRef<(HTMLDivElement | null)[]>([]);

  const targetPRef = useRef<number>(0);
  const currentPRef = useRef<number>(0);
  const metalRef = useRef<MetalKey>(metal);
  const selectedSlugRef = useRef<KeepsakeSlug>(selectedSlug);
  const interactiveRef = useRef<boolean>(false);
  const manualOverrideRef = useRef<number | null>(null);
  const manualScrollYRef = useRef<number>(0);
  const wakeLoopRef = useRef<() => void>(() => {});

  const sheetsRef = useRef<{
    steel: HTMLImageElement | null;
    brass: HTMLImageElement | null;
  }>({ steel: null, brass: null });

  // Detect prefers-reduced-motion once on client
  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => {
      const isReduced = mq.matches;
      setReducedMotion(isReduced);
      if (isReduced) {
        targetPRef.current = 1;
        currentPRef.current = 1;
        interactiveRef.current = true;
        setInteractiveMode(true);
        wakeLoopRef.current();
      }
    };
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  // Keep refs synchronized with React state
  useEffect(() => {
    metalRef.current = metal;
    wakeLoopRef.current();
  }, [metal]);

  useEffect(() => {
    selectedSlugRef.current = selectedSlug;
    if (selectedSlug !== "collar-tags") {
      setTagSide("front");
    }
    wakeLoopRef.current();
  }, [selectedSlug]);

  // Track stage dimensions for exact curved Bezier pixel placement
  useEffect(() => {
    const stageEl = stageRef.current;
    if (!stageEl) return;
    const update = () => {
      const rect = stageEl.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setStageDims({ w: rect.width, h: rect.height });
      }
    };
    update();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(update);
    ro.observe(stageEl);
    return () => ro.disconnect();
  }, []);

  // Scroll listener mapping pinned runway travel -> continuous [0, 1]
  useEffect(() => {
    if (reducedMotion) return;
    function handleScroll() {
      const runway = runwayRef.current;
      const stage = stageRef.current;
      if (!runway || !stage) return;
      const rect = runway.getBoundingClientRect();
      const totalTravel = Math.max(1, runway.offsetHeight - stage.offsetHeight);
      const scrolled = 56 - rect.top;

      if (
        manualOverrideRef.current !== null &&
        Math.abs(window.scrollY - manualScrollYRef.current) > 40
      ) {
        manualOverrideRef.current = null;
      }
      if (manualOverrideRef.current !== null) return;

      const nextP = clamp01(scrolled / totalTravel);
      if (Math.abs(nextP - targetPRef.current) > 0.0001) {
        targetPRef.current = nextP;
        wakeLoopRef.current();
      }
    }
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, [reducedMotion]);

  // Preload GPU-rendered 36-frame sprite sheets & run demand-driven 60fps loop
  useEffect(() => {
    let cancelled = false;
    let rafId = 0;
    let lastPhase: CraftPhaseKey = "engrave";
    let lastInteractive = false;

    function loadImg(src: string): Promise<HTMLImageElement> {
      return new Promise((resolve, reject) => {
        const img = new Image();
        img.decoding = "async";
        img.onload = () => {
          if (typeof img.decode === "function") {
            img.decode().catch(() => {}).then(() => resolve(img));
          } else {
            resolve(img);
          }
        };
        img.onerror = reject;
        img.src = src;
        if (img.complete && img.naturalWidth > 0) {
          resolve(img);
        }
      });
    }

    function drawCraftFrame(frameFloat: number, activeMetal: MetalKey) {
      const canvas = canvasRef.current;
      const sheet = sheetsRef.current[activeMetal];
      if (!canvas || !sheet) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const cw = Math.max(1, Math.round(canvas.clientWidth * dpr));
      const ch = Math.max(1, Math.round(canvas.clientHeight * dpr));
      if (canvas.width !== cw || canvas.height !== ch) {
        canvas.width = cw;
        canvas.height = ch;
      }
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      ctx.clearRect(0, 0, cw, ch);
      const clamped = Math.max(0, Math.min(TOTAL_CRAFT_FRAMES - 1, frameFloat));
      const idx0 = Math.floor(clamped);
      const idx1 = Math.min(TOTAL_CRAFT_FRAMES - 1, idx0 + 1);
      const blend = clamped - idx0;

      const drawCell = (idx: number, alpha: number) => {
        if (alpha <= 0.004) return;
        const row = Math.floor(idx / SPRITE_COLS);
        const col = idx % SPRITE_COLS;
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.drawImage(
          sheet,
          col * SPRITE_FRAME,
          row * SPRITE_FRAME,
          SPRITE_FRAME,
          SPRITE_FRAME,
          0,
          0,
          cw,
          ch
        );
        ctx.restore();
      };

      drawCell(idx0, 1);
      if (idx1 !== idx0 && blend > 0.01) {
        drawCell(idx1, blend);
      }
    }

    function paint(): boolean {
      const stageEl = stageRef.current;
      if (!stageEl) return false;
      const sw = stageEl.clientWidth || 1280;
      const sh = stageEl.clientHeight || 720;
      const isMob = sw <= 720;

      let animating = false;
      const target = targetPRef.current;
      if (reducedMotion) {
        currentPRef.current = target;
      } else {
        const delta = target - currentPRef.current;
        if (Math.abs(delta) < 0.00035) {
          currentPRef.current = target;
        } else {
          currentPRef.current += delta * 0.11;
          animating = true;
        }
      }

      const p = currentPRef.current;
      const craftProgress = clamp01(p / P_CRAFT_END);
      const forkProgress = clamp01((p - P_FORK_START) / (P_FORK_END - P_FORK_START));
      const isInteractive = p >= 0.72;

      if (progressRuleRef.current) {
        progressRuleRef.current.style.setProperty(
          "--craft-p",
          craftProgress.toFixed(4)
        );
      }

      // Sync discrete React state ONLY at clean phase boundaries
      const nextPhase: CraftPhaseKey =
        craftProgress < 0.38 ? "engrave" : craftProgress < 0.72 ? "cut" : "polish";
      if (nextPhase !== lastPhase) {
        lastPhase = nextPhase;
        setPhase(nextPhase);
      }
      if (isInteractive !== lastInteractive) {
        lastInteractive = isInteractive;
        interactiveRef.current = isInteractive;
        setInteractiveMode(isInteractive);
      }

      // 1) Craft macro hero disc frame render & clean handoff fade at fork onset
      const craftOpacity =
        forkProgress <= 0.01 ? 1 : 1 - clamp01((forkProgress - 0.01) / 0.09);
      if (craftWrapRef.current) {
        craftWrapRef.current.style.opacity = craftOpacity.toFixed(4);
      }
      if (craftOpacity > 0.005) {
        drawCraftFrame(craftProgress * (TOTAL_CRAFT_FRAMES - 1), metalRef.current);
      }

      // 2) Fork Bezier hairline paths visibility (quiet bloom during fork, then vanish)
      if (forkSvgRef.current) {
        const pathAlpha =
          forkProgress > 0.02 && forkProgress < 0.98
            ? Math.sin(forkProgress * Math.PI) * 0.55
            : 0;
        forkSvgRef.current.style.opacity = pathAlpha.toFixed(4);
      }

      // 3) Position all 4 keepsakes cleanly along curved Bezier paths -> Interactive finish
      const originX = (isMob ? 0.5 : 0.54) * sw;
      const originY = (isMob ? 0.4 : 0.47) * sh;
      const macroSize = isMob
        ? Math.min(sw * 0.64, 250)
        : sw <= 1120
          ? Math.max(230, Math.min(Math.min(sw * 0.4, sh * 0.46), 360))
          : Math.max(248, Math.min(Math.min(sw * 0.36, sh * 0.5), 400));

      // Compute active focus anchor so non-selected pieces gently yield breathing room
      const activeSpec =
        KEEPSAKES.find((k) => k.slug === selectedSlugRef.current) ?? KEEPSAKES[0];
      const activeFocus = isMob ? activeSpec.focusMobile : activeSpec.focusDesktop;
      const activeFocusX = (activeFocus.x / 100) * sw;
      const activeFocusY = (activeFocus.y / 100) * sh;

      KEEPSAKES.forEach((item, index) => {
        const el = pieceRefs.current[index];
        if (!el) return;

        const baseW = isMob ? item.baseWidthMobile : item.baseWidthDesktop;
        const baseH = baseW / item.aspect;
        const rest = isMob ? item.restMobile : item.restDesktop;
        const focus = isMob ? item.focusMobile : item.focusDesktop;
        const ctrl = isMob ? item.ctrlMobile : item.ctrlDesktop;

        const restX = (rest.x / 100) * sw;
        const restY = (rest.y / 100) * sh;
        const focusX = (focus.x / 100) * sw;
        const focusY = (focus.y / 100) * sh;
        const ctrlX = (ctrl.x / 100) * sw;
        const ctrlY = (ctrl.y / 100) * sh;

        const isSelected = selectedSlugRef.current === item.slug;

        if (forkProgress <= 0.004) {
          // Hidden cleanly while Craft Intro owns center stage
          el.style.width = `${baseW}px`;
          el.style.height = `${baseH}px`;
          el.style.opacity = "0";
          el.style.setProperty("--pin-inv-scale", "1");
          el.style.transform = `translate3d(${(originX - baseW * 0.5).toFixed(1)}px, ${(originY - baseH * 0.5).toFixed(1)}px, 0) scale(${(macroSize / baseW).toFixed(4)})`;
          return;
        }

        // Local staggered fork curve per piece
        const localRaw = clamp01(
          (forkProgress - item.forkDelay) / Math.max(0.2, 1 - item.forkDelay)
        );
        const t = easeOutCubic(localRaw);

        // During Interactive Finish (forkProgress === 1), selected piece enlarges 1.5x–1.8x
        // toward focal sweet spot while the other 3 gently yield breathing room!
        const settleFocusT = easeOutCubic(clamp01((forkProgress - 0.72) / 0.28));

        let yieldX = 0;
        let yieldY = 0;
        if (!isSelected && !isMob && settleFocusT > 0.01) {
          const dx = restX - activeFocusX;
          const dy = restY - activeFocusY;
          const dist = Math.hypot(dx, dy) || 1;
          // Gentle radial nudge (~38px max when nearby) so dimmed neighbors never touch enlarged piece
          const push = Math.max(0, 1 - dist / (sw * 0.32)) * 46 * settleFocusT;
          yieldX = (dx / dist) * push;
          yieldY = (dy / dist) * push * 0.65;
        }

        const targetX = isSelected
          ? lerp(restX, focusX, settleFocusT)
          : Math.min(sw * 0.81, Math.max(sw * 0.34, restX + yieldX));
        const targetY = isSelected
          ? lerp(restY, focusY, settleFocusT)
          : Math.min(sh * 0.8, Math.max(sh * 0.18, restY + yieldY));

        const x =
          forkProgress >= 0.995
            ? targetX
            : quadBezier(originX, ctrlX, targetX, t);
        const y =
          forkProgress >= 0.995
            ? targetY
            : quadBezier(originY, ctrlY, targetY, t);

        // Piece 01 Collar Tag starts at exact macroSize (seamless handoff from Frame 35!)
        // Companion pieces emerge gracefully from behind the polished disc
        const startScale = index === 0 ? macroSize / baseW : 0.42;
        const focusScale = isMob ? item.focusScaleMobile : item.focusScaleDesktop;
        const restScale = isInteractive && !isSelected ? 0.86 : 1;
        const finalScale = isSelected
          ? lerp(1, focusScale, settleFocusT)
          : lerp(1, restScale, settleFocusT);
        const scale =
          forkProgress >= 0.995
            ? finalScale
            : lerp(startScale, finalScale, t);

        const pieceOpacity =
          index === 0
            ? clamp01(forkProgress / 0.08)
            : easeOutCubic(clamp01(localRaw / 0.34));

        el.style.width = `${baseW}px`;
        el.style.height = `${baseH}px`;
        el.style.opacity = pieceOpacity.toFixed(4);
        el.style.setProperty("--pin-inv-scale", (1 / Math.max(0.5, scale)).toFixed(4));
        el.style.transform = `translate3d(${(x - baseW * 0.5).toFixed(1)}px, ${(y - baseH * 0.5).toFixed(1)}px, 0) scale(${scale.toFixed(4)})`;
      });

      return animating;
    }

    function tick() {
      rafId = 0;
      if (cancelled) return;
      if (paint()) {
        rafId = window.requestAnimationFrame(tick);
      }
    }

    function wakeLoop() {
      if (cancelled) return;
      if (rafId === 0) {
        rafId = window.requestAnimationFrame(tick);
      }
    }

    wakeLoopRef.current = wakeLoop;

    // Load active metal first for snappy reveal, then warm the companion metal
    const initialMetal = metalRef.current;
    const otherMetal: MetalKey = initialMetal === "steel" ? "brass" : "steel";

    loadImg(`/atelier/craft-sheet-${initialMetal}.webp`)
      .then((img) => {
        if (cancelled) return;
        sheetsRef.current[initialMetal] = img;
        paint();
        setCanvasReady(true);
        wakeLoop();
        return loadImg(`/atelier/craft-sheet-${otherMetal}.webp`);
      })
      .then((img2) => {
        if (cancelled || !img2) return;
        sheetsRef.current[otherMetal] = img2;
        wakeLoop();
      })
      .catch(() => {
        // Poster fallback stays cleanly visible
      });

    // Initial layout pass so reduced-motion or scroll-restored states paint immediately
    paint();
    window.addEventListener("resize", wakeLoop);

    return () => {
      cancelled = true;
      wakeLoopRef.current = () => {};
      if (rafId !== 0) window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", wakeLoop);
    };
  }, [reducedMotion]);

  // Smoothly scrub runway to any target scroll fraction [0, 1]
  const scrubToProgress = useCallback(
    (progress: number) => {
      const clamped = clamp01(progress);
      if (reducedMotion) {
        targetPRef.current = clamped;
        currentPRef.current = clamped;
        wakeLoopRef.current();
        return;
      }
      const runway = runwayRef.current;
      const stage = stageRef.current;
      if (runway && stage && typeof window !== "undefined") {
        const totalTravel = Math.max(1, runway.offsetHeight - stage.offsetHeight);
        const runwayTop = runway.getBoundingClientRect().top + window.scrollY;
        const targetY = Math.max(0, runwayTop - 56 + clamped * totalTravel);
        manualOverrideRef.current = clamped;
        manualScrollYRef.current = targetY;
        targetPRef.current = clamped;
        wakeLoopRef.current();
        window.scrollTo({ top: targetY, behavior: "smooth" });
        return;
      }
      manualOverrideRef.current = clamped;
      targetPRef.current = clamped;
      wakeLoopRef.current();
    },
    [reducedMotion]
  );

  const handleCraftStepSelect = useCallback(
    (step: (typeof CRAFT_PHASES)[number]) => {
      setPhase(step.key);
      scrubToProgress(step.scrollTarget);
    },
    [scrubToProgress]
  );

  const handleKeepsakeSelect = useCallback(
    (slug: KeepsakeSlug) => {
      setSelectedSlug(slug);
      if (!interactiveRef.current) {
        scrubToProgress(0.88);
      }
    },
    [scrubToProgress]
  );

  const handleCraftKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
      let next = -1;
      if (e.key === "ArrowDown" || e.key === "ArrowRight") {
        next = (index + 1) % CRAFT_PHASES.length;
      } else if (e.key === "ArrowUp" || e.key === "ArrowLeft") {
        next = (index - 1 + CRAFT_PHASES.length) % CRAFT_PHASES.length;
      }
      if (next === -1) return;
      e.preventDefault();
      handleCraftStepSelect(CRAFT_PHASES[next]);
      const list = e.currentTarget.closest('[role="tablist"]');
      list?.querySelectorAll<HTMLButtonElement>('[role="tab"]')[next]?.focus();
    },
    [handleCraftStepSelect]
  );

  const handleKeepsakeKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
      let next = -1;
      if (e.key === "ArrowDown" || e.key === "ArrowRight") {
        next = (index + 1) % KEEPSAKES.length;
      } else if (e.key === "ArrowUp" || e.key === "ArrowLeft") {
        next = (index - 1 + KEEPSAKES.length) % KEEPSAKES.length;
      }
      if (next === -1) return;
      e.preventDefault();
      handleKeepsakeSelect(KEEPSAKES[next].slug);
      const list = e.currentTarget.closest('[role="tablist"]');
      list?.querySelectorAll<HTMLButtonElement>('[role="tab"]')[next]?.focus();
    },
    [handleKeepsakeSelect]
  );

  const activeKeepsake =
    KEEPSAKES.find((k) => k.slug === selectedSlug) ?? KEEPSAKES[0];
  const isMob = stageDims.w <= 720;
  const originX = (isMob ? 0.5 : 0.54) * stageDims.w;
  const originY = (isMob ? 0.4 : 0.47) * stageDims.h;
  const metalLabel = METAL_QUERY_LABELS[metal];
  const customizeHref = `/shop/${activeKeepsake.slug}?metal=${encodeURIComponent(metalLabel)}#upload`;

  return (
    <HeroRunway ref={runwayRef} aria-label={t("stageAria")}>
      <StickyStage ref={stageRef}>
        <AtelierHairlineGrid aria-hidden="true" />

        <StageHeader>
          <StageHeading>
            {t("headingBefore")}
            <em>{t("headingAccent")}</em>
            {t("headingAfter")}
            <br />
            {t("headingLine2")}
          </StageHeading>
        </StageHeader>

        {/* Subtle curved Bezier guide hairlines visible gently during the fork */}
        <ForkPathsSvg
          ref={forkSvgRef}
          viewBox={`0 0 ${Math.max(1, stageDims.w)} ${Math.max(1, stageDims.h)}`}
          preserveAspectRatio="none"
          aria-hidden="true"
          style={{ opacity: 0 }}
        >
          {KEEPSAKES.map((item) => {
            const rest = isMob ? item.restMobile : item.restDesktop;
            const ctrl = isMob ? item.ctrlMobile : item.ctrlDesktop;
            const rx = (rest.x / 100) * stageDims.w;
            const ry = (rest.y / 100) * stageDims.h;
            const cx = (ctrl.x / 100) * stageDims.w;
            const cy = (ctrl.y / 100) * stageDims.h;
            return (
              <path
                key={item.slug}
                d={`M ${originX.toFixed(1)} ${originY.toFixed(1)} Q ${cx.toFixed(1)} ${cy.toFixed(1)} ${rx.toFixed(1)} ${ry.toFixed(1)}`}
                fill="none"
                stroke={salon.gold}
                strokeOpacity="0.38"
                strokeWidth="1"
                strokeDasharray="3 5"
              />
            );
          })}
        </ForkPathsSvg>

        {/* Act 1 — Single macro hero disc driven by 36-frame GPU sprite sheet */}
        <CraftStageWrap ref={craftWrapRef}>
          <CraftAnchor>
            <CraftShadow aria-hidden="true" />
            <CraftPoster
              src={`/atelier/craft-poster-${metal}.webp`}
              alt={t("craftSteps.engrave.caption")}
              $hidden={canvasReady}
              fetchPriority="high"
              decoding="sync"
            />
            <CraftCanvas
              ref={canvasRef}
              $ready={canvasReady}
              aria-hidden="true"
            />
          </CraftAnchor>
        </CraftStageWrap>

        {/* Act 2 & 3 — Curved forking into all 4 distinct-pet solid-metal keepsakes */}
        <PiecesLayer>
          {KEEPSAKES.map((item, index) => {
            const imgs = ATELIER_KEEPSAKE_IMAGES[item.slug];
            const isSelected = interactiveMode && selectedSlug === item.slug;
            const isDimmed = interactiveMode && selectedSlug !== item.slug;
            const isCollarTag = item.slug === "collar-tags";
            const showReverse = isCollarTag && isSelected && tagSide === "reverse";
            const frontSrc = metal === "brass" ? imgs.brass : imgs.steel;
            const reverseSrc =
              metal === "brass" ? imgs.reverseBrass : imgs.reverseSteel;

            return (
              <PieceSlot
                key={item.slug}
                ref={(node) => {
                  pieceRefs.current[index] = node;
                }}
                $selected={isSelected}
                $interactive={interactiveMode}
                $dimmed={isDimmed}
              >
                <PieceButton
                  type="button"
                  $selected={isSelected}
                  $dimmed={isDimmed}
                  aria-pressed={isSelected}
                  aria-label={`${item.num} ${t(`pieces.${item.slug}.name`)} — $${item.price}`}
                  onClick={() => handleKeepsakeSelect(item.slug)}
                >
                  {isCollarTag && reverseSrc ? (
                    <CoinFlipStage>
                      <CoinFlipInner $flipped={showReverse}>
                        <CoinFace>
                          <PieceImg
                            src={frontSrc}
                            alt={`${t(`pieces.${item.slug}.name`)} (${t(`pieces.${item.slug}.pet`)})`}
                          />
                        </CoinFace>
                        <CoinFace $back>
                          <PieceImg
                            src={reverseSrc}
                            alt={`${t(`pieces.${item.slug}.name`)} — ${t("reverse")}`}
                          />
                        </CoinFace>
                      </CoinFlipInner>
                    </CoinFlipStage>
                  ) : (
                    <PieceImg
                      src={frontSrc}
                      alt={`${t(`pieces.${item.slug}.name`)} (${t(`pieces.${item.slug}.pet`)})`}
                    />
                  )}

                  {/* Whisper-quiet hairline pin */}
                  <HairlinePin
                    $active={isSelected}
                    $visible={interactiveMode}
                    $x={item.pinOffset.x}
                    $y={item.pinOffset.y}
                    $align={item.pinOffset.align}
                    aria-hidden="true"
                  >
                    <PinDot $active={isSelected} />
                    <PinStem $active={isSelected} />
                    <PinNum $active={isSelected} $align={item.pinOffset.align}>
                      {item.num}
                    </PinNum>
                  </HairlinePin>
                </PieceButton>
              </PieceSlot>
            );
          })}
        </PiecesLayer>

        {/* Right-side minimal hairline rail: Craft phases (01–03) -> Keepsakes (01–04) */}
        <RightRailShell>
          <RailList
            $active={!interactiveMode}
            role="tablist"
            aria-label={t("craftRailAria")}
          >
            <HairlineProgressRule ref={progressRuleRef} aria-hidden="true" />
            {CRAFT_PHASES.map((step, index) => {
              const isActive = phase === step.key;
              return (
                <CraftStepBtn
                  key={step.key}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  tabIndex={isActive ? 0 : -1}
                  $active={isActive}
                  onClick={() => handleCraftStepSelect(step)}
                  onKeyDown={(e) => handleCraftKeyDown(e, index)}
                >
                  <CraftStepNum $active={isActive}>
                    {t(`craftSteps.${step.key}.num`)}
                  </CraftStepNum>
                  <span>{t(`craftSteps.${step.key}.code`)}</span>
                </CraftStepBtn>
              );
            })}
          </RailList>

          <RailList
            $active={interactiveMode}
            role="tablist"
            aria-label={t("keepsakeRailAria")}
          >
            {KEEPSAKES.map((item, index) => {
              const isActive = selectedSlug === item.slug;
              return (
                <KeepsakeRailBtn
                  key={item.slug}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  tabIndex={isActive ? 0 : -1}
                  $active={isActive}
                  onClick={() => handleKeepsakeSelect(item.slug)}
                  onKeyDown={(e) => handleKeepsakeKeyDown(e, index)}
                >
                  <RailMetaRow>
                    <RailNum $active={isActive}>{item.num}</RailNum>
                    <RailPrice>${item.price}</RailPrice>
                  </RailMetaRow>
                  <RailPieceName $active={isActive}>
                    {t(`pieces.${item.slug}.name`)}
                  </RailPieceName>
                </KeepsakeRailBtn>
              );
            })}
          </RailList>
        </RightRailShell>

        {/* Floating bottom-left translucent alabaster card */}
        <FloatingCard aria-live="polite">
          {!interactiveMode ? (
            <>
              <CardTopRow>
                <CardIndex>
                  {t(`craftSteps.${phase}.num`)} · {t(`craftSteps.${phase}.code`)}
                </CardIndex>
              </CardTopRow>
              <CardTitle>{t(`craftSteps.${phase}.label`)}</CardTitle>
              <CardNote>{t(`craftSteps.${phase}.caption`)}</CardNote>
              <CardControlRow>
                <AtelierMetalToggle compact />
              </CardControlRow>
              <CardActionRow>
                <PrimaryCta href={customizeHref}>
                  <span>{t("customize")}</span>
                  <ArrowRightIcon size={13} />
                </PrimaryCta>
                <QuietScrollBtn
                  type="button"
                  onClick={() => scrubToProgress(0.88)}
                >
                  <span>01–04</span>
                  <ArrowDownIcon size={12} />
                </QuietScrollBtn>
              </CardActionRow>
            </>
          ) : (
            <>
              <CardTopRow>
                <CardIndex>
                  {activeKeepsake.num} ·{" "}
                  {t(`pieces.${activeKeepsake.slug}.pet`).toUpperCase()}
                </CardIndex>
                <CardPrice>${activeKeepsake.price}</CardPrice>
              </CardTopRow>
              <CardTitle>{t(`pieces.${activeKeepsake.slug}.name`)}</CardTitle>
              <CardNote>{t(`pieces.${activeKeepsake.slug}.note`)}</CardNote>
              <CardControlRow>
                <AtelierMetalToggle compact />
                {activeKeepsake.slug === "collar-tags" ? (
                  <SideToggleGroup role="group" aria-label={t("sideAria")}>
                    <SideBtn
                      type="button"
                      $active={tagSide === "front"}
                      aria-pressed={tagSide === "front"}
                      onClick={() => setTagSide("front")}
                    >
                      {t("front")}
                    </SideBtn>
                    <SideBtn
                      type="button"
                      $active={tagSide === "reverse"}
                      aria-pressed={tagSide === "reverse"}
                      onClick={() => setTagSide("reverse")}
                    >
                      {t("reverse")}
                    </SideBtn>
                  </SideToggleGroup>
                ) : null}
              </CardControlRow>
              <CardActionRow>
                <PrimaryCta href={customizeHref}>
                  <span>{t("customize")}</span>
                  <ArrowRightIcon size={13} />
                </PrimaryCta>
                <QuietScrollBtn
                  type="button"
                  onClick={() => scrubToProgress(0.14)}
                >
                  <span>01 {t("craftSteps.engrave.code")}</span>
                </QuietScrollBtn>
              </CardActionRow>
            </>
          )}
        </FloatingCard>

        <BottomHint $hidden={interactiveMode} aria-hidden="true">
          <span>{t("scrollCue")}</span>
          <ArrowDownIcon size={12} />
        </BottomHint>
      </StickyStage>
    </HeroRunway>
  );
}
