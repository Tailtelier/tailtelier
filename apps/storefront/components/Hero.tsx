"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import styled from "@emotion/styled";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import {
  ATELIER_CRAFT_LAYERS,
  ATELIER_KEEPSAKE_IMAGES,
  METAL_QUERY_LABELS,
  useAtelierShowcase,
  type MetalKey,
} from "@/components/context/AtelierShowcaseContext";
import { AtelierMetalToggle } from "@/components/AtelierMetalToggle";
import {
  ArrowDownIcon,
  ArrowRightIcon,
  ArrowUpIcon,
} from "@/components/ui/Icons";
import craftPathRaw from "@/lib/atelier-craft-path.json";
import { salon } from "./salonTokens";

type CraftPhaseKey = "engrave" | "cut" | "polish";
type KeepsakeSlug = "collar-tags" | "keychains" | "necklaces" | "bracelets";

type CraftPathData = {
  cx: number;
  cy: number;
  r: number;
  rows: [number, number, number][];
  perimeter: [number, number][];
  hole: [number, number][];
};

const CRAFT_PATH = craftPathRaw as CraftPathData;

// Precompute cumulative serpentine scanline travel for uniform MOPA beam velocity
const ROW_CUM_DIST: number[] = [];
let TOTAL_SCAN_DIST = 0;
for (let i = 0; i < CRAFT_PATH.rows.length; i++) {
  ROW_CUM_DIST.push(TOTAL_SCAN_DIST);
  const [, x0, x1] = CRAFT_PATH.rows[i];
  TOTAL_SCAN_DIST += Math.max(0.008, x1 - x0);
}

// Single source of truth for scroll timeline & craft phase boundaries
const P_CRAFT_END = 0.56;
const P_FINALE_END = 0.74;

const CRAFT_CUT_START = 0.42;
const CRAFT_POLISH_START = 0.74;

const CRAFT_PHASES: readonly {
  key: CraftPhaseKey;
  scrollTarget: number;
}[] = [
  { key: "engrave", scrollTarget: 0.14 },
  { key: "cut", scrollTarget: 0.31 },
  { key: "polish", scrollTarget: 0.49 },
];

type Pos = { x: number; y: number };

type KeepsakeSpec = {
  slug: KeepsakeSlug;
  num: string;
  price: number;
  aspect: number; // natural width / height
  baseWidthDesktop: number;
  baseWidthMobile: number;
  focusScaleDesktop: number;
  focusScaleMobile: number;
  // Gentle arrival drift offset (px at 1280 baseline) as companion pieces glide softly into place
  entryDrift: { dx: number; dy: number };
  entryDelay: number;
  // Hairline pin anchor relative to piece box (%)
  pinOffset: { x: number; y: number; align: "left" | "right" };
};

const KEEPSAKES: readonly KeepsakeSpec[] = [
  {
    slug: "collar-tags",
    num: "01",
    price: 49,
    aspect: 1,
    baseWidthDesktop: 192,
    baseWidthMobile: 118,
    focusScaleDesktop: 1.98,
    focusScaleMobile: 1.78,
    entryDrift: { dx: 0, dy: 0 },
    entryDelay: 0,
    pinOffset: { x: 4, y: 24, align: "left" },
  },
  {
    slug: "keychains",
    num: "02",
    price: 44,
    aspect: 1440 / 1800,
    baseWidthDesktop: 164,
    baseWidthMobile: 104,
    focusScaleDesktop: 1.92,
    focusScaleMobile: 1.72,
    entryDrift: { dx: 18, dy: -26 },
    entryDelay: 0.08,
    pinOffset: { x: 96, y: 66, align: "right" },
  },
  {
    slug: "necklaces",
    num: "03",
    price: 69,
    aspect: 1440 / 1800,
    baseWidthDesktop: 176,
    baseWidthMobile: 110,
    focusScaleDesktop: 1.9,
    focusScaleMobile: 1.68,
    entryDrift: { dx: 34, dy: -16 },
    entryDelay: 0.16,
    pinOffset: { x: 94, y: 74, align: "right" },
  },
  {
    slug: "bracelets",
    num: "04",
    price: 59,
    aspect: 1920 / 1460,
    baseWidthDesktop: 248,
    baseWidthMobile: 148,
    focusScaleDesktop: 1.92,
    focusScaleMobile: 1.64,
    entryDrift: { dx: 20, dy: 28 },
    entryDelay: 0.24,
    pinOffset: { x: 94, y: 58, align: "right" },
  },
] as const;

// Choreographed desktop compositions (% of stage) per active selection.
// Calibrated at 1280x664 and 1440x844 so the 4-piece finale fills ~65–75% of the stage,
// the active piece enlarges ~1.9x–2.0x toward center-focus, and dimmed neighbors keep
// generous daylight (especially >= 115px visual clearance between active 03 Necklace chain
// and dimmed 02 Keychain rim at 1280px).
const COMPOSITION_DESKTOP: Record<KeepsakeSlug, Record<KeepsakeSlug, Pos>> = {
  "collar-tags": {
    "collar-tags": { x: 45, y: 47 },
    keychains: { x: 69, y: 20 },
    necklaces: { x: 78, y: 50 },
    bracelets: { x: 66, y: 79 },
  },
  keychains: {
    "collar-tags": { x: 35, y: 36 },
    keychains: { x: 55, y: 47 },
    necklaces: { x: 77, y: 45 },
    bracelets: { x: 75, y: 78 },
  },
  necklaces: {
    "collar-tags": { x: 37, y: 52 },
    keychains: { x: 40, y: 21 },
    necklaces: { x: 64, y: 45 },
    bracelets: { x: 49, y: 80 },
  },
  bracelets: {
    "collar-tags": { x: 42, y: 23 },
    keychains: { x: 60, y: 19 },
    necklaces: { x: 78, y: 24 },
    bracelets: { x: 56, y: 57 },
  },
};

const COMPOSITION_MOBILE: Record<KeepsakeSlug, Record<KeepsakeSlug, Pos>> = {
  "collar-tags": {
    "collar-tags": { x: 50, y: 37 },
    keychains: { x: 18, y: 26 },
    necklaces: { x: 84, y: 29 },
    bracelets: { x: 80, y: 51 },
  },
  keychains: {
    "collar-tags": { x: 18, y: 28 },
    keychains: { x: 50, y: 37 },
    necklaces: { x: 84, y: 29 },
    bracelets: { x: 80, y: 51 },
  },
  necklaces: {
    "collar-tags": { x: 18, y: 49 },
    keychains: { x: 18, y: 25 },
    necklaces: { x: 50, y: 37 },
    bracelets: { x: 82, y: 51 },
  },
  bracelets: {
    "collar-tags": { x: 20, y: 24 },
    keychains: { x: 50, y: 22 },
    necklaces: { x: 82, y: 25 },
    bracelets: { x: 50, y: 42 },
  },
};

type TextureSource = ImageBitmap | HTMLImageElement;

type CraftTexturePack = {
  rawSheet: TextureSource;
  wasteSheet: TextureSource;
  engravePlate: TextureSource;
  rawDisc: TextureSource;
  finalTag: TextureSource;
};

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

// Piecewise-linear mapping so the hairline progress rule lands on dot 02 at
// exact CRAFT_CUT_START and dot 03 at exact CRAFT_POLISH_START.
function craftToRailProgress(craftP: number): number {
  if (craftP <= CRAFT_CUT_START) {
    return (craftP / CRAFT_CUT_START) * 0.5;
  }
  if (craftP <= CRAFT_POLISH_START) {
    return (
      0.5 +
      ((craftP - CRAFT_CUT_START) / (CRAFT_POLISH_START - CRAFT_CUT_START)) *
        0.5
    );
  }
  return 1;
}

// Sample a point and local tangent along a closed normalized polyline [0..1]
function samplePolyline(
  pts: [number, number][],
  fraction: number,
  w: number,
  h: number
): { x: number; y: number; tx: number; ty: number; count: number; frac: number } {
  const n = pts.length;
  const f = clamp01(fraction) * n;
  const idx = Math.min(n - 1, Math.floor(f));
  const nextIdx = (idx + 1) % n;
  const sub = f - idx;
  const p0 = pts[idx];
  const p1 = pts[nextIdx];
  return {
    x: lerp(p0[0], p1[0], sub) * w,
    y: lerp(p0[1], p1[1], sub) * h,
    tx: (p1[0] - p0[0]) * w,
    ty: (p1[1] - p0[1]) * h,
    count: idx,
    frac: sub,
  };
}

function tracePolylineSegment(
  ctx: CanvasRenderingContext2D,
  pts: [number, number][],
  fraction: number,
  w: number,
  h: number
) {
  const n = pts.length;
  if (n < 2 || fraction <= 0.001) return;
  const clamped = clamp01(fraction);
  const full = clamped >= 0.999;
  const f = clamped * n;
  const idx = full ? n - 1 : Math.min(n - 1, Math.floor(f));
  const sub = full ? 1 : f - idx;

  ctx.beginPath();
  ctx.moveTo(pts[0][0] * w, pts[0][1] * h);
  for (let i = 1; i <= idx; i++) {
    ctx.lineTo(pts[i][0] * w, pts[i][1] * h);
  }
  if (full) {
    ctx.closePath();
  } else {
    const p0 = pts[idx];
    const p1 = pts[(idx + 1) % n];
    ctx.lineTo(lerp(p0[0], p1[0], sub) * w, lerp(p0[1], p1[1], sub) * h);
  }
}

// Restrained luxury MOPA fiber-laser pinpoint beam + 4 fast-fading ember flecks
function drawMopaPinpoint(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  nowMs: number,
  dirX: number,
  intensity: number
) {
  if (intensity <= 0.02) return;
  const flicker =
    0.87 +
    0.13 *
      (0.58 * Math.sin(nowMs * 0.053) +
        0.42 * Math.sin(nowMs * 0.131 + x * 0.07 + y * 0.05));
  const a = clamp01(intensity * flicker);

  ctx.save();
  ctx.globalCompositeOperation = "lighter";

  // 1) Minimal warm-gold outer halo (tight ~11px radius — no wide blurry bar)
  const outerR = 11.5 * scale;
  const outerGrad = ctx.createRadialGradient(x, y, 0, x, y, outerR);
  outerGrad.addColorStop(0, `rgba(222, 182, 108, ${(0.24 * a).toFixed(3)})`);
  outerGrad.addColorStop(0.45, `rgba(176, 141, 87, ${(0.08 * a).toFixed(3)})`);
  outerGrad.addColorStop(1, "rgba(176, 141, 87, 0)");
  ctx.fillStyle = outerGrad;
  ctx.beginPath();
  ctx.arc(x, y, outerR, 0, Math.PI * 2);
  ctx.fill();

  // 2) Crisp champagne-gold inner focal ring (~4.5px radius)
  const midR = 4.6 * scale;
  const midGrad = ctx.createRadialGradient(x, y, 0, x, y, midR);
  midGrad.addColorStop(0, `rgba(255, 246, 222, ${(0.82 * a).toFixed(3)})`);
  midGrad.addColorStop(0.55, `rgba(232, 192, 118, ${(0.26 * a).toFixed(3)})`);
  midGrad.addColorStop(1, "rgba(214, 174, 98, 0)");
  ctx.fillStyle = midGrad;
  ctx.beginPath();
  ctx.arc(x, y, midR, 0, Math.PI * 2);
  ctx.fill();

  // 3) Razor-sharp white-hot MOPA core (~1.85px radius)
  const coreR = 1.85 * scale;
  const coreGrad = ctx.createRadialGradient(x, y, 0, x, y, coreR);
  coreGrad.addColorStop(0, `rgba(255, 255, 252, ${(0.98 * intensity).toFixed(3)})`);
  coreGrad.addColorStop(0.6, `rgba(255, 249, 232, ${(0.86 * a).toFixed(3)})`);
  coreGrad.addColorStop(1, "rgba(255, 240, 200, 0)");
  ctx.fillStyle = coreGrad;
  ctx.beginPath();
  ctx.arc(x, y, coreR, 0, Math.PI * 2);
  ctx.fill();

  // 4) Whisper-fine optical focus cross glint
  const crossLen = 4.6 * scale;
  ctx.strokeStyle = `rgba(255, 251, 240, ${(0.32 * a).toFixed(3)})`;
  ctx.lineWidth = Math.max(0.7, 0.75 * scale);
  ctx.beginPath();
  ctx.moveTo(x - crossLen, y);
  ctx.lineTo(x + crossLen, y);
  ctx.moveTo(x, y - crossLen);
  ctx.lineTo(x, y + crossLen);
  ctx.stroke();

  // 5) 4 tiny, fast-fading ember flecks ejecting along short restrained arcs
  ctx.globalCompositeOperation = "source-over";
  const EMBER_COUNT = 4;
  for (let i = 0; i < EMBER_COUNT; i++) {
    const lifeMs = 148 + i * 24;
    const raw = nowMs / lifeMs + i * 0.29;
    const phase = raw - Math.floor(raw);
    const cycle = Math.floor(raw);
    const h1 = Math.sin(cycle * 127.1 + i * 311.7) * 43758.5453;
    const r1 = h1 - Math.floor(h1);
    const h2 = Math.sin(cycle * 269.5 + i * 183.3) * 43758.5453;
    const r2 = h2 - Math.floor(h2);

    const baseAngle = dirX >= 0 ? Math.PI : 0;
    const angle = baseAngle + (r1 - 0.5) * 1.45 - 0.32;
    const dist = (9 + r2 * 13) * scale;
    const ex = x + Math.cos(angle) * dist * phase;
    const ey =
      y + Math.sin(angle) * dist * phase + 5.2 * scale * phase * phase;
    const fade = Math.pow(1 - phase, 1.75) * intensity;
    if (fade <= 0.04) continue;

    const r = Math.max(0.65, (1.55 - phase * 0.85) * scale);
    // Subtle warm-amber micro-halo so tiny flecks read crisply even on bright steel
    ctx.fillStyle = `rgba(176, 118, 38, ${(fade * 0.45).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(ex, ey, r * 1.9, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle =
      phase < 0.36
        ? `rgba(255, 250, 232, ${(fade * 0.96).toFixed(3)})`
        : `rgba(226, 168, 72, ${(fade * 0.88).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(ex, ey, r, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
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
  top: 24px;
  left: 28px;
  z-index: 14;
  max-width: 440px;
  pointer-events: none;

  ${tablet} {
    top: 20px;
    left: 22px;
    max-width: 370px;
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
  font-size: clamp(1.95rem, 2.85vw, 2.75rem);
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
  width: clamp(260px, min(38vw, 54vh), 420px);
  height: clamp(260px, min(38vw, 54vh), 420px);

  ${tablet} {
    left: 52%;
    width: clamp(240px, min(42vw, 48vh), 376px);
    height: clamp(240px, min(42vw, 48vh), 376px);
  }

  ${mobile} {
    left: 50%;
    top: 40%;
    width: min(66vw, 260px);
    height: min(66vw, 260px);
  }
`;

const CraftShadow = styled.div`
  position: absolute;
  inset: 14% 12% 3% 12%;
  border-radius: 50%;
  background: radial-gradient(
    circle at 50% 54%,
    rgba(43, 38, 32, 0.21) 0%,
    rgba(43, 38, 32, 0.08) 48%,
    rgba(43, 38, 32, 0) 74%
  );
  transform: translateY(15px);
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
      ? "transform 540ms cubic-bezier(0.16, 1, 0.3, 1), opacity 380ms cubic-bezier(0.16, 1, 0.3, 1)"
      : "none"};

  @media (prefers-reduced-motion: reduce) {
    transition: opacity 220ms ease;
  }
`;

const PieceGroundShadow = styled("span", {
  shouldForwardProp: (prop) => prop !== "$selected" && prop !== "$dimmed",
})<{ $selected: boolean; $dimmed: boolean }>`
  position: absolute;
  left: 16%;
  right: 16%;
  bottom: -4%;
  height: 15%;
  border-radius: 50%;
  background: radial-gradient(
    ellipse at 50% 50%,
    rgba(43, 38, 32, 0.19) 0%,
    rgba(43, 38, 32, 0.07) 52%,
    rgba(43, 38, 32, 0) 76%
  );
  opacity: ${(p) => (p.$selected ? 0.95 : p.$dimmed ? 0.45 : 0.72)};
  transform: scale(${(p) => (p.$selected ? 1.04 : 0.92)});
  pointer-events: none;
  transition: opacity 320ms ease, transform 420ms cubic-bezier(0.16, 1, 0.3, 1);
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
  opacity: ${(p) => (p.$dimmed ? 0.27 : 1)};
  filter: ${(p) =>
    p.$selected
      ? "drop-shadow(0 20px 26px rgba(43, 38, 32, 0.18))"
      : p.$dimmed
        ? "blur(1.5px) saturate(0.82) drop-shadow(0 8px 12px rgba(43, 38, 32, 0.08))"
        : "drop-shadow(0 14px 18px rgba(43, 38, 32, 0.13))"};
  transition: opacity 340ms cubic-bezier(0.16, 1, 0.3, 1),
    filter 380ms cubic-bezier(0.16, 1, 0.3, 1);

  &:hover {
    opacity: ${(p) => (p.$dimmed ? 0.88 : 1)};
    filter: ${(p) =>
      p.$selected
        ? "drop-shadow(0 22px 28px rgba(43, 38, 32, 0.21))"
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

const MetalStack = styled.div`
  position: relative;
  width: 100%;
  height: 100%;
`;

const PieceImg = styled("img", {
  shouldForwardProp: (prop) => prop !== "$visible",
})<{ $visible: boolean }>`
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: contain;
  display: block;
  opacity: ${(p) => (p.$visible ? 1 : 0)};
  user-select: none;
  pointer-events: none;
  transition: opacity 220ms ease;

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`;

// Whisper-quiet hairline pin; counter-scaled by --pin-inv-scale so pins stay
// razor-delicate even on ~2x enlarged pieces.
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
    top: 14px;
    bottom: 14px;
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
  top: 14px;
  bottom: 14px;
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
  bottom: 64px;
  z-index: 15;
  width: 318px;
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
    bottom: 62px;
    width: 298px;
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
  font-family: ${salon.mono};
  font-size: 0.72rem;
  font-weight: 500;
  letter-spacing: 0.08em;
  font-variant-numeric: tabular-nums;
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
  bottom: 64px;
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

  const runwayRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const craftWrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const maskCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const progressRuleRef = useRef<HTMLSpanElement>(null);
  const pieceRefs = useRef<(HTMLDivElement | null)[]>([]);

  const targetPRef = useRef<number>(0);
  const currentPRef = useRef<number>(0);
  const metalRef = useRef<MetalKey>(metal);
  const selectedSlugRef = useRef<KeepsakeSlug>(selectedSlug);
  const interactiveRef = useRef<boolean>(false);
  const stageVisibleRef = useRef<boolean>(true);
  const manualOverrideRef = useRef<number | null>(null);
  const manualScrollYRef = useRef<number>(0);
  const wakeLoopRef = useRef<() => void>(() => {});

  const texturesRef = useRef<{
    steel: CraftTexturePack | null;
    brass: CraftTexturePack | null;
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

  // Pause live MOPA laser micro-flicker when Hero scrolls completely offscreen
  useEffect(() => {
    const runway = runwayRef.current;
    if (!runway || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(
      (entries) => {
        const visible = entries.some((e) => e.isIntersecting);
        stageVisibleRef.current = visible;
        if (visible) wakeLoopRef.current();
      },
      { threshold: 0.01 }
    );
    io.observe(runway);
    return () => io.disconnect();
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

  // Pre-decode Retina craft layers to GPU ImageBitmaps & run 60fps damped loop
  useEffect(() => {
    let cancelled = false;
    let rafId = 0;
    let lastTs = 0;
    let lastPhase: CraftPhaseKey = "engrave";
    let lastInteractive = false;

    async function loadTexture(src: string): Promise<TextureSource> {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        el.decoding = "async";
        el.onload = () => {
          if (typeof el.decode === "function") {
            el.decode().catch(() => {}).then(() => resolve(el));
          } else {
            resolve(el);
          }
        };
        el.onerror = reject;
        el.src = src;
        if (el.complete && el.naturalWidth > 0) resolve(el);
      });
      if (typeof window.createImageBitmap === "function") {
        try {
          return await window.createImageBitmap(img);
        } catch {
          return img;
        }
      }
      return img;
    }

    async function loadMetalPack(key: MetalKey): Promise<CraftTexturePack> {
      const urls = ATELIER_CRAFT_LAYERS[key];
      const [rawSheet, wasteSheet, engravePlate, rawDisc, finalTag] =
        await Promise.all([
          loadTexture(urls.rawSheet),
          loadTexture(urls.wasteSheet),
          loadTexture(urls.engravePlate),
          loadTexture(urls.rawDisc),
          loadTexture(urls.finalTag),
        ]);
      return { rawSheet, wasteSheet, engravePlate, rawDisc, finalTag };
    }

    function ensureMaskCanvas(cw: number, ch: number): HTMLCanvasElement {
      let mc = maskCanvasRef.current;
      if (!mc) {
        mc = document.createElement("canvas");
        maskCanvasRef.current = mc;
      }
      if (mc.width !== cw || mc.height !== ch) {
        mc.width = cw;
        mc.height = ch;
      }
      return mc;
    }

    function drawCraftCanvas(
      craftProgress: number,
      activeMetal: MetalKey,
      nowMs: number
    ): boolean {
      const canvas = canvasRef.current;
      const tex = texturesRef.current[activeMetal];
      if (!canvas || !tex) return false;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const cw = Math.max(1, Math.round(canvas.clientWidth * dpr));
      const ch = Math.max(1, Math.round(canvas.clientHeight * dpr));
      if (canvas.width !== cw || canvas.height !== ch) {
        canvas.width = cw;
        canvas.height = ch;
      }
      const ctx = canvas.getContext("2d");
      if (!ctx) return false;

      const s = cw / 420; // Normalized visual scale relative to 420px reference
      ctx.clearRect(0, 0, cw, ch);

      // -------------------------------------------------------------------
      // Phase 01 — ENGRAVE: Serpentine MOPA fiber-laser pinpoint + 2x mask
      // -------------------------------------------------------------------
      if (craftProgress < CRAFT_CUT_START) {
        const engraveT = clamp01(craftProgress / CRAFT_CUT_START);
        ctx.drawImage(tex.rawSheet, 0, 0, cw, ch);

        if (engraveT <= 0.002) {
          return false;
        }

        if (engraveT >= 0.996 || CRAFT_PATH.rows.length === 0) {
          ctx.drawImage(tex.engravePlate, 0, 0, cw, ch);
          return false;
        }

        // Locate exact serpentine scan row and x position along cumulative distance
        const targetDist = engraveT * TOTAL_SCAN_DIST;
        let rowIdx = 0;
        let lo = 0;
        let hi = CRAFT_PATH.rows.length - 1;
        while (lo <= hi) {
          const mid = (lo + hi) >> 1;
          if (ROW_CUM_DIST[mid] <= targetDist) {
            rowIdx = mid;
            lo = mid + 1;
          } else {
            hi = mid - 1;
          }
        }

        const [rowY, xLeft, xRight] = CRAFT_PATH.rows[rowIdx];
        const rowLen = Math.max(0.008, xRight - xLeft);
        const rowFrac = clamp01((targetDist - ROW_CUM_DIST[rowIdx]) / rowLen);
        const dir = rowIdx % 2 === 0 ? 1 : -1;
        const beamX =
          (dir > 0 ? lerp(xLeft, xRight, rowFrac) : lerp(xRight, xLeft, rowFrac)) *
          cw;
        const beamY = rowY * ch;

        const prevY =
          rowIdx > 0
            ? (CRAFT_PATH.rows[rowIdx - 1][0] + rowY) * 0.5 * ch
            : Math.max(0, beamY - 2 * s);
        const nextY =
          rowIdx < CRAFT_PATH.rows.length - 1
            ? (rowY + CRAFT_PATH.rows[rowIdx + 1][0]) * 0.5 * ch
            : Math.min(ch, beamY + 2 * s);

        // Atomic GPU clip revealing 2x photorealistic etched portrait ONLY
        // on completed rows above + partial active scanline strictly behind pinpoint
        ctx.save();
        ctx.beginPath();
        if (prevY > 0) {
          ctx.rect(0, 0, cw, prevY);
        }
        const bandH = Math.max(1.5, nextY - prevY);
        if (dir > 0) {
          ctx.rect(0, prevY, Math.max(0, beamX), bandH);
        } else {
          ctx.rect(beamX, prevY, Math.max(0, cw - beamX), bandH);
        }
        ctx.clip();
        ctx.drawImage(tex.engravePlate, 0, 0, cw, ch);
        ctx.restore();

        // Tiny localized cooling trail (~14px strictly behind pinpoint on active row)
        const trailLen = 14 * s;
        const trailStart =
          dir > 0 ? Math.max(xLeft * cw, beamX - trailLen) : beamX;
        const trailEnd =
          dir > 0 ? beamX : Math.min(xRight * cw, beamX + trailLen);
        if (trailEnd - trailStart > 1) {
          const tGrad = ctx.createLinearGradient(
            dir > 0 ? trailStart : trailEnd,
            beamY,
            dir > 0 ? trailEnd : trailStart,
            beamY
          );
          tGrad.addColorStop(0, "rgba(176, 141, 87, 0)");
          tGrad.addColorStop(1, "rgba(255, 224, 158, 0.45)");
          ctx.strokeStyle = tGrad;
          ctx.lineWidth = Math.max(1, 1.2 * s);
          ctx.beginPath();
          ctx.moveTo(trailStart, beamY);
          ctx.lineTo(trailEnd, beamY);
          ctx.stroke();
        }

        drawMopaPinpoint(ctx, beamX, beamY, s, nowMs, dir, 1);
        return true; // Laser actively firing -> keep subtle micro-flicker alive
      }

      // -------------------------------------------------------------------
      // Phase 02 — CUT: Perimeter + eyelet kerf tracing -> clean separation
      // -------------------------------------------------------------------
      if (craftProgress < CRAFT_POLISH_START) {
        const cutT = clamp01(
          (craftProgress - CRAFT_CUT_START) /
            (CRAFT_POLISH_START - CRAFT_CUT_START)
        );
        const TRACE_END = 0.64;

        if (cutT <= TRACE_END) {
          const traceT = cutT / TRACE_END;
          const outerT = clamp01(traceT / 0.86);
          const holeT = clamp01((traceT - 0.86) / 0.14);

          ctx.drawImage(tex.rawSheet, 0, 0, cw, ch);
          ctx.drawImage(tex.engravePlate, 0, 0, cw, ch);

          // Recessed dark oxidized laser kerf along traced perimeter & eyelet hole
          const kerfColor =
            activeMetal === "brass"
              ? "rgba(34, 23, 10, 0.86)"
              : "rgba(19, 23, 29, 0.86)";
          ctx.save();
          ctx.lineCap = "round";
          ctx.lineJoin = "round";

          // Outer disc + smooth-min eyelet lug contour
          ctx.strokeStyle = "rgba(255, 246, 222, 0.24)";
          ctx.lineWidth = 3.1 * s;
          tracePolylineSegment(ctx, CRAFT_PATH.perimeter, outerT, cw, ch);
          ctx.stroke();

          ctx.strokeStyle = kerfColor;
          ctx.lineWidth = 1.9 * s;
          tracePolylineSegment(ctx, CRAFT_PATH.perimeter, outerT, cw, ch);
          ctx.stroke();

          // Top eyelet punch hole
          if (holeT > 0.005) {
            ctx.strokeStyle = kerfColor;
            ctx.lineWidth = 1.75 * s;
            tracePolylineSegment(ctx, CRAFT_PATH.hole, holeT, cw, ch);
            ctx.stroke();
          }
          ctx.restore();

          // Active MOPA cut pinpoint at exact perimeter/hole frontier
          const tip =
            holeT > 0.005
              ? samplePolyline(CRAFT_PATH.hole, holeT, cw, ch)
              : samplePolyline(CRAFT_PATH.perimeter, outerT, cw, ch);
          drawMopaPinpoint(ctx, tip.x, tip.y, s, nowMs, tip.tx, 1);
          return true;
        }

        // Sub-phase B: Clean offcut waste sheet expansion & fade revealing rawDisc
        const sepT = easeOutCubic((cutT - TRACE_END) / (1 - TRACE_END));
        ctx.drawImage(tex.rawDisc, 0, 0, cw, ch);

        const wasteAlpha = 1 - sepT;
        if (wasteAlpha > 0.005) {
          const wasteScale = 1 + sepT * 0.085;
          const wasteDy = sepT * 18 * s;
          ctx.save();
          ctx.globalAlpha = wasteAlpha;
          ctx.translate(cw * 0.5, ch * 0.5 + wasteDy);
          ctx.scale(wasteScale, wasteScale);
          ctx.drawImage(tex.wasteSheet, -cw * 0.5, -ch * 0.5, cw, ch);
          ctx.restore();
        }
        return false;
      }

      // -------------------------------------------------------------------
      // Phase 03 — POLISH: Anisotropic satin studio sheen sweep -> finalTag
      // -------------------------------------------------------------------
      const polishT = clamp01(
        (craftProgress - CRAFT_POLISH_START) / (1 - CRAFT_POLISH_START)
      );

      if (polishT >= 0.992) {
        ctx.drawImage(tex.finalTag, 0, 0, cw, ch);
        return false;
      }

      ctx.drawImage(tex.rawDisc, 0, 0, cw, ch);

      const mc = ensureMaskCanvas(cw, ch);
      const mctx = mc.getContext("2d");
      if (mctx) {
        // 1) Reveal full-res polished keepsake progressively behind the diagonal sweep
        const front = lerp(-0.18, 1.18, polishT);
        mctx.globalCompositeOperation = "source-over";
        mctx.clearRect(0, 0, cw, ch);
        mctx.drawImage(tex.finalTag, 0, 0, cw, ch);
        mctx.globalCompositeOperation = "destination-in";
        const revealGrad = mctx.createLinearGradient(0, 0, cw, ch);
        const s0 = clamp01(front - 0.14);
        const s1 = clamp01(front + 0.14);
        revealGrad.addColorStop(0, "rgba(0,0,0,1)");
        revealGrad.addColorStop(s0, "rgba(0,0,0,1)");
        revealGrad.addColorStop(s1, "rgba(0,0,0,0)");
        revealGrad.addColorStop(1, "rgba(0,0,0,0)");
        mctx.fillStyle = revealGrad;
        mctx.fillRect(0, 0, cw, ch);
        mctx.globalCompositeOperation = "source-over";
        ctx.drawImage(mc, 0, 0, cw, ch);

        // 2) Clipped anisotropic studio sheen band strictly inside the disc silhouette
        const sheenStrength = Math.sin(polishT * Math.PI) * 0.36;
        if (sheenStrength > 0.01) {
          mctx.globalCompositeOperation = "source-over";
          mctx.clearRect(0, 0, cw, ch);
          mctx.drawImage(tex.finalTag, 0, 0, cw, ch);
          mctx.globalCompositeOperation = "source-in";
          const bandGrad = mctx.createLinearGradient(0, 0, cw, ch);
          const b0 = clamp01(front - 0.16);
          const bMid = clamp01(front);
          const b1 = clamp01(front + 0.16);
          const sheenRgb =
            activeMetal === "brass" ? "255, 245, 214" : "250, 252, 255";
          bandGrad.addColorStop(0, `rgba(${sheenRgb}, 0)`);
          bandGrad.addColorStop(b0, `rgba(${sheenRgb}, 0)`);
          bandGrad.addColorStop(
            bMid,
            `rgba(${sheenRgb}, ${sheenStrength.toFixed(3)})`
          );
          bandGrad.addColorStop(b1, `rgba(${sheenRgb}, 0)`);
          bandGrad.addColorStop(1, `rgba(${sheenRgb}, 0)`);
          mctx.fillStyle = bandGrad;
          mctx.fillRect(0, 0, cw, ch);
          mctx.globalCompositeOperation = "source-over";

          ctx.save();
          ctx.globalCompositeOperation = "screen";
          ctx.drawImage(mc, 0, 0, cw, ch);
          ctx.restore();
        }
      }
      return false;
    }

    function paint(nowMs: number): boolean {
      const stageEl = stageRef.current;
      if (!stageEl) return false;
      const sw = stageEl.clientWidth || 1280;
      const sh = stageEl.clientHeight || 664;
      const isMob = sw <= 720;

      // Frame-rate independent exponential scroll damping (silky at 60Hz & 120Hz)
      const dt = lastTs > 0 ? Math.min(0.05, (nowMs - lastTs) / 1000) : 1 / 60;
      lastTs = nowMs;

      let animating = false;
      const target = targetPRef.current;
      if (reducedMotion) {
        currentPRef.current = target;
      } else {
        const delta = target - currentPRef.current;
        if (Math.abs(delta) < 0.0003) {
          currentPRef.current = target;
        } else {
          const factor = 1 - Math.exp(-10.5 * dt);
          currentPRef.current += delta * factor;
          animating = true;
        }
      }

      const p = currentPRef.current;
      const craftProgress = clamp01(p / P_CRAFT_END);
      const settleProgress = clamp01(
        (p - P_CRAFT_END) / (P_FINALE_END - P_CRAFT_END)
      );
      const isInteractive = p >= P_FINALE_END - 0.004;

      if (progressRuleRef.current) {
        const railP = craftToRailProgress(craftProgress);
        progressRuleRef.current.style.setProperty("--craft-p", railP.toFixed(4));
      }

      // Sync discrete React state at exact unified boundaries
      const nextPhase: CraftPhaseKey =
        craftProgress < CRAFT_CUT_START
          ? "engrave"
          : craftProgress < CRAFT_POLISH_START
            ? "cut"
            : "polish";
      if (nextPhase !== lastPhase) {
        lastPhase = nextPhase;
        setPhase(nextPhase);
      }
      if (isInteractive !== lastInteractive) {
        lastInteractive = isInteractive;
        interactiveRef.current = isInteractive;
        setInteractiveMode(isInteractive);
      }

      // 1) Craft macro hero disc render & seamless fade into Piece 01 at P_CRAFT_END
      const craftOpacity =
        settleProgress <= 0.01
          ? 1
          : 1 - clamp01((settleProgress - 0.01) / 0.12);
      if (craftWrapRef.current) {
        craftWrapRef.current.style.opacity = craftOpacity.toFixed(4);
      }
      if (craftOpacity > 0.005) {
        const beamActive = drawCraftCanvas(
          craftProgress,
          metalRef.current,
          nowMs
        );
        if (beamActive && !reducedMotion && stageVisibleRef.current) {
          animating = true;
        }
      }

      // 2) Graceful no-fork settle & 65–75% stage-filling interactive constellation
      const originX = (isMob ? 0.5 : 0.54) * sw;
      const originY = (isMob ? 0.4 : 0.47) * sh;
      const macroSize = isMob
        ? Math.min(sw * 0.66, 260)
        : sw <= 1120
          ? Math.max(240, Math.min(Math.min(sw * 0.42, sh * 0.48), 376))
          : Math.max(260, Math.min(Math.min(sw * 0.38, sh * 0.54), 420));

      const stageScale = isMob
        ? Math.max(0.84, Math.min(1.12, sw / 390))
        : Math.max(0.76, Math.min(1.22, Math.min(sw / 1280, sh / 664)));

      const activeLayout = isMob
        ? COMPOSITION_MOBILE[selectedSlugRef.current]
        : COMPOSITION_DESKTOP[selectedSlugRef.current];

      KEEPSAKES.forEach((item, index) => {
        const el = pieceRefs.current[index];
        if (!el) return;

        const baseW =
          (isMob ? item.baseWidthMobile : item.baseWidthDesktop) * stageScale;
        const baseH = baseW / item.aspect;
        const slotPos = activeLayout[item.slug];
        const targetX = (slotPos.x / 100) * sw;
        const targetY = (slotPos.y / 100) * sh;
        const isSelected = selectedSlugRef.current === item.slug;

        const focusScale = isMob
          ? item.focusScaleMobile
          : item.focusScaleDesktop;
        const dimScale = isMob ? 0.72 : 0.88;
        const finalScale = isSelected ? focusScale : dimScale;

        if (settleProgress <= 0.004) {
          // Hidden cleanly while Craft Intro owns center stage
          el.style.width = `${baseW.toFixed(1)}px`;
          el.style.height = `${baseH.toFixed(1)}px`;
          el.style.opacity = "0";
          el.style.setProperty("--pin-inv-scale", "1");
          if (index === 0) {
            el.style.transform = `translate3d(${(originX - baseW * 0.5).toFixed(1)}px, ${(originY - baseH * 0.5).toFixed(1)}px, 0) scale(${(macroSize / baseW).toFixed(4)})`;
          } else {
            const startX = targetX + item.entryDrift.dx * stageScale;
            const startY = targetY + item.entryDrift.dy * stageScale;
            el.style.transform = `translate3d(${(startX - baseW * 0.5).toFixed(1)}px, ${(startY - baseH * 0.5).toFixed(1)}px, 0) scale(${(finalScale * 0.88).toFixed(4)})`;
          }
          return;
        }

        let x: number;
        let y: number;
        let scale: number;
        let opacity: number;

        if (index === 0) {
          // Piece 01 Collar Tag settles gracefully straight from the polished macro disc
          const t = easeOutCubic(settleProgress);
          const handoffScale = macroSize / baseW;
          x = lerp(originX, targetX, t);
          y = lerp(originY, targetY, t);
          scale = lerp(handoffScale, finalScale, t);
          opacity = clamp01(settleProgress / 0.1);
        } else {
          // Companion pieces softly fade & glide gently into position (no literal fork!)
          const localRaw = clamp01(
            (settleProgress - item.entryDelay) / Math.max(0.25, 1 - item.entryDelay)
          );
          const t = easeOutCubic(localRaw);
          const startX = targetX + item.entryDrift.dx * stageScale;
          const startY = targetY + item.entryDrift.dy * stageScale;
          x = lerp(startX, targetX, t);
          y = lerp(startY, targetY, t);
          scale = lerp(finalScale * 0.88, finalScale, t);
          opacity = easeOutCubic(clamp01(localRaw / 0.62));
        }

        el.style.width = `${baseW.toFixed(1)}px`;
        el.style.height = `${baseH.toFixed(1)}px`;
        el.style.opacity = opacity.toFixed(4);
        el.style.setProperty(
          "--pin-inv-scale",
          (1 / Math.max(0.5, scale)).toFixed(4)
        );
        el.style.transform = `translate3d(${(x - baseW * 0.5).toFixed(1)}px, ${(y - baseH * 0.5).toFixed(1)}px, 0) scale(${scale.toFixed(4)})`;
      });

      return animating;
    }

    function tick(now: number) {
      rafId = 0;
      if (cancelled) return;
      if (paint(now)) {
        rafId = window.requestAnimationFrame(tick);
      }
    }

    function wakeLoop() {
      if (cancelled) return;
      if (rafId === 0) {
        lastTs = 0;
        rafId = window.requestAnimationFrame(tick);
      }
    }

    wakeLoopRef.current = wakeLoop;

    // Pre-decode active metal first for snappy reveal, then companion metal in parallel
    const initialMetal = metalRef.current;
    const otherMetal: MetalKey = initialMetal === "steel" ? "brass" : "steel";

    loadMetalPack(initialMetal)
      .then((pack) => {
        if (cancelled) return;
        texturesRef.current[initialMetal] = pack;
        paint(performance.now());
        setCanvasReady(true);
        wakeLoop();
        return loadMetalPack(otherMetal);
      })
      .then((pack2) => {
        if (cancelled || !pack2) return;
        texturesRef.current[otherMetal] = pack2;
        wakeLoop();
      })
      .catch(() => {
        // Poster fallback stays cleanly visible
      });

    paint(performance.now());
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

        {/* Act 1 — Single macro hero disc driven by 60fps MOPA fiber-laser canvas */}
        <CraftStageWrap ref={craftWrapRef}>
          <CraftAnchor>
            <CraftShadow aria-hidden="true" />
            <CraftPoster
              src={ATELIER_CRAFT_LAYERS[metal].rawSheet}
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

        {/* Act 2 & 3 — Smooth settle & 4-piece Retina keepsake finale */}
        <PiecesLayer>
          {KEEPSAKES.map((item, index) => {
            const imgs = ATELIER_KEEPSAKE_IMAGES[item.slug];
            const isSelected = interactiveMode && selectedSlug === item.slug;
            const isDimmed = interactiveMode && selectedSlug !== item.slug;
            const isCollarTag = item.slug === "collar-tags";
            const showReverse =
              isCollarTag && isSelected && tagSide === "reverse";
            const pieceAlt = `${t(`pieces.${item.slug}.name`)} (${t(`pieces.${item.slug}.pet`)})`;
            const reverseAlt = `${t(`pieces.${item.slug}.name`)} — ${t("reverse")}`;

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
                <PieceGroundShadow
                  $selected={isSelected}
                  $dimmed={isDimmed}
                  aria-hidden="true"
                />
                <PieceButton
                  type="button"
                  $selected={isSelected}
                  $dimmed={isDimmed}
                  aria-pressed={isSelected}
                  aria-label={`${item.num} ${t(`pieces.${item.slug}.name`)} — $${item.price}`}
                  onClick={() => handleKeepsakeSelect(item.slug)}
                >
                  {isCollarTag && imgs.reverseSteel && imgs.reverseBrass ? (
                    <CoinFlipStage>
                      <CoinFlipInner $flipped={showReverse}>
                        <CoinFace>
                          <MetalStack>
                            <PieceImg
                              src={imgs.steel}
                              alt={metal === "steel" ? pieceAlt : ""}
                              aria-hidden={metal !== "steel" ? true : undefined}
                              $visible={metal === "steel"}
                              decoding="async"
                            />
                            <PieceImg
                              src={imgs.brass}
                              alt={metal === "brass" ? pieceAlt : ""}
                              aria-hidden={metal !== "brass" ? true : undefined}
                              $visible={metal === "brass"}
                              decoding="async"
                            />
                          </MetalStack>
                        </CoinFace>
                        <CoinFace $back>
                          <MetalStack>
                            <PieceImg
                              src={imgs.reverseSteel}
                              alt={metal === "steel" ? reverseAlt : ""}
                              aria-hidden={metal !== "steel" ? true : undefined}
                              $visible={metal === "steel"}
                              decoding="async"
                            />
                            <PieceImg
                              src={imgs.reverseBrass}
                              alt={metal === "brass" ? reverseAlt : ""}
                              aria-hidden={metal !== "brass" ? true : undefined}
                              $visible={metal === "brass"}
                              decoding="async"
                            />
                          </MetalStack>
                        </CoinFace>
                      </CoinFlipInner>
                    </CoinFlipStage>
                  ) : (
                    <MetalStack>
                      <PieceImg
                        src={imgs.steel}
                        alt={metal === "steel" ? pieceAlt : ""}
                        aria-hidden={metal !== "steel" ? true : undefined}
                        $visible={metal === "steel"}
                        decoding="async"
                      />
                      <PieceImg
                        src={imgs.brass}
                        alt={metal === "brass" ? pieceAlt : ""}
                        aria-hidden={metal !== "brass" ? true : undefined}
                        $visible={metal === "brass"}
                        decoding="async"
                      />
                    </MetalStack>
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
                  {t(`craftSteps.${phase}.num`)} ·{" "}
                  {t(`craftSteps.${phase}.code`)}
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
                  <ArrowUpIcon size={12} />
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
