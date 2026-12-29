"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import styled from "@emotion/styled";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { useCart } from "@/components/hooks/useCart";
import {
  ArrowDownIcon,
  CameraIcon,
  MizuhikiKnotIcon,
} from "@/components/ui/Icons";
import { salon } from "./salonTokens";

type StageKey = "photo" | "proof" | "engraving" | "heirloom";
type MetalKey = "steel" | "brass";

const STAGES: { key: StageKey; progress: number }[] = [
  { key: "photo", progress: 0 },
  { key: "proof", progress: 0.34 },
  { key: "engraving", progress: 0.65 },
  { key: "heirloom", progress: 1 },
];

const KEEPSAKES = [
  { slug: "collar-tags", shortKey: "tagsShort", price: 49 },
  { slug: "keychains", shortKey: "keychainsShort", price: 44 },
  { slug: "necklaces", shortKey: "necklacesShort", price: 69 },
  { slug: "bracelets", shortKey: "braceletsShort", price: 59 },
] as const;

const tablet = "@media (max-width: 1100px)";
const mobile = "@media (max-width: 720px)";

// Extended sticky scroll runway (+1480px desktop, +1080px full-screen mobile)
// pacing proofing, weighted 360deg horological inspection turn, and twin heirloom reveal.
const HeroRunway = styled.section`
  position: relative;
  height: calc(min(calc(100svh - 56px), 860px) + 1480px);
  background: ${salon.bg};

  ${mobile} {
    height: calc(100svh - 56px + 1080px);
  }

  @media (prefers-reduced-motion: reduce) {
    height: auto;
  }
`;

const StickyStage = styled.div`
  position: sticky;
  top: 56px;
  height: min(calc(100svh - 56px), 860px);
  min-height: 620px;
  width: 100%;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  background: ${salon.bg};

  ${mobile} {
    height: calc(100svh - 56px);
    min-height: 580px;
  }

  @media (prefers-reduced-motion: reduce) {
    position: relative;
    top: 0;
  }
`;

const VisualLayer = styled.div`
  position: absolute;
  inset: 0 0 48px 0;
  overflow: hidden;
  background: ${salon.bg};

  ${mobile} {
    inset: 0;
  }
`;

const FallbackPicture = styled.picture`
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  display: block;
`;

const FallbackPlate = styled.img`
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: 50% 50%;
  display: block;
  user-select: none;
  pointer-events: none;
`;

const StageCanvas = styled.canvas`
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  display: block;
  opacity: 0;
  pointer-events: none;
`;

// Warm candlelit lower chestnut scrim ensuring AAA legibility beneath headline and dock
// while letting the pale paulownia wood tray glow cleanly above on both desktop and mobile.
const BottomScrim = styled.div`
  position: absolute;
  inset: 0 0 48px 0;
  pointer-events: none;
  background: linear-gradient(
    180deg,
    rgba(33, 21, 16, 0.14) 0%,
    rgba(33, 21, 16, 0) 18%,
    rgba(33, 21, 16, 0.06) 54%,
    rgba(33, 21, 16, 0.72) 82%,
    rgba(33, 21, 16, 0.94) 100%
  );

  ${mobile} {
    inset: 0;
    background: linear-gradient(
      180deg,
      rgba(33, 21, 16, 0.16) 0%,
      rgba(33, 21, 16, 0) 12%,
      rgba(33, 21, 16, 0) 41%,
      rgba(33, 21, 16, 0.74) 55%,
      rgba(33, 21, 16, 0.93) 72%,
      rgba(33, 21, 16, 0.98) 100%
    );
  }
`;

const ChapterRail = styled.div`
  position: absolute;
  right: clamp(18px, 2.2vw, 34px);
  top: 34%;
  transform: translateY(-50%);
  z-index: 6;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 24px;
  padding-right: 26px;

  &::before {
    content: "";
    position: absolute;
    right: 8px;
    top: 4px;
    bottom: 40px;
    width: 1px;
    background: rgba(206, 158, 86, 0.22);
  }

  ${tablet} {
    right: 16px;
    gap: 20px;
  }

  ${mobile} {
    position: relative;
    right: auto;
    top: auto;
    transform: none;
    width: 100%;
    flex-direction: row;
    justify-content: space-between;
    align-items: center;
    padding: 2px 12px 6px;
    gap: 4px;
    border-top: 0;
    border-bottom: 0;
    background: transparent;
    backdrop-filter: none;

    &::before {
      right: 16px;
      left: 16px;
      top: auto;
      bottom: 0;
      width: auto;
      height: 1px;
      background: rgba(206, 158, 86, 0.22);
    }
  }
`;

const RailProgressFill = styled.span`
  position: absolute;
  right: 8px;
  top: 4px;
  bottom: 40px;
  width: 1px;
  transform-origin: top center;
  transform: scaleY(0.34);
  background: linear-gradient(
    180deg,
    rgba(206, 158, 86, 0.78) 0%,
    rgba(184, 80, 61, 0.92) 100%
  );
  pointer-events: none;

  ${mobile} {
    right: 16px;
    left: 16px;
    top: auto;
    bottom: 0;
    width: auto;
    height: 1.5px;
    transform-origin: left center;
    transform: scaleX(0.34);
    background: linear-gradient(
      90deg,
      rgba(206, 158, 86, 0.85) 0%,
      rgba(184, 80, 61, 0.95) 100%
    );
  }
`;

const ChapterBtn = styled("button", {
  shouldForwardProp: (prop) => prop !== "$active",
})<{ $active: boolean }>`
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 1px;
  background: none;
  border: 0;
  padding: 2px 0;
  cursor: pointer;
  text-align: right;
  color: ${(p) => (p.$active ? "#f2e5d3" : salon.inkMuted)};
  transition: color 0.2s ease;

  &:hover {
    color: #f2e5d3;
  }

  &:focus-visible {
    outline: 2px solid ${salon.accent};
    outline-offset: 4px;
    border-radius: 4px;
  }

  ${mobile} {
    align-items: center;
    justify-content: center;
    text-align: center;
    min-height: 40px;
    padding: 3px 2px;
    flex: 1;
  }
`;

const CordNode = styled("span", {
  shouldForwardProp: (prop) => prop !== "$active",
})<{ $active: boolean }>`
  position: absolute;
  right: ${(p) => (p.$active ? "-28px" : "-21px")};
  top: 50%;
  transform: translateY(-50%);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: ${(p) => (p.$active ? "20px" : "7px")};
  height: ${(p) => (p.$active ? "36px" : "7px")};
  border-radius: 50%;
  background: ${(p) => (p.$active ? "transparent" : "#9c7a49")};
  color: ${salon.seal};
  filter: ${(p) =>
    p.$active ? "drop-shadow(0 0 8px rgba(196, 86, 62, 0.58))" : "none"};
  transition: color 0.2s ease, background 0.2s ease;

  ${mobile} {
    display: none;
  }
`;

const ChapterNum = styled("span", {
  shouldForwardProp: (prop) => prop !== "$active",
})<{ $active: boolean }>`
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-family: ${salon.mono};
  font-size: 0.72rem;
  letter-spacing: 0.06em;
  font-variant-numeric: tabular-nums;
  color: ${(p) => (p.$active ? salon.accent : salon.inkMuted)};
`;

const MobileSealDot = styled.span`
  display: none;

  ${mobile} {
    display: inline-block;
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: ${salon.seal};
    box-shadow: 0 0 0 2px rgba(184, 80, 61, 0.28);
    flex-shrink: 0;
  }
`;

const ChapterLabel = styled("span", {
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

const RailScrollHint = styled("a", {
  shouldForwardProp: (prop) => prop !== "$dim",
})<{ $dim: boolean }>`
  display: inline-flex;
  align-items: center;
  gap: 8px;
  margin-top: 6px;
  margin-right: -24px;
  font-family: ${salon.sans};
  font-size: 0.74rem;
  color: ${salon.inkMuted};
  opacity: ${(p) => (p.$dim ? 0.42 : 0.9)};
  white-space: nowrap;
  transition: opacity 0.25s ease, color 0.15s ease;

  &:hover {
    color: ${salon.kiri};
  }

  ${mobile} {
    display: none;
  }
`;

const LowerOverlay = styled.div`
  position: relative;
  z-index: 5;
  width: 100%;
  padding: 0 clamp(24px, 4.9vw, 66px) 34px;
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: end;
  gap: 28px;

  & > * {
    min-width: 0;
  }

  ${tablet} {
    grid-template-columns: minmax(0, 1fr);
    gap: 18px;
    padding: 0 24px 26px;
  }

  ${mobile} {
    padding: 10px 16px 14px;
    gap: 8px;
    background: transparent;
  }
`;

const HeroCopy = styled.div`
  display: flex;
  flex-direction: column;
  gap: 12px;
  max-width: 500px;

  ${mobile} {
    gap: 5px;
  }
`;

const Headline = styled.h1`
  font-family: ${salon.serif};
  font-weight: 400;
  font-size: clamp(2.45rem, 4.15vw, 3.55rem);
  line-height: 1.04;
  letter-spacing: -0.015em;
  color: #f2e5d3;
  text-shadow: 0 2px 26px rgba(15, 8, 4, 0.58);

  ${mobile} {
    font-size: clamp(1.64rem, 6.7vw, 2.02rem);
    line-height: 1.05;
    text-shadow: 0 2px 18px rgba(15, 8, 4, 0.65);
  }
`;

const LeadCopy = styled.p`
  font-family: ${salon.sans};
  font-size: 0.96rem;
  line-height: 1.5;
  color: #dfd0be;
  max-width: 472px;
  text-wrap: pretty;
  text-shadow: 0 1px 16px rgba(15, 8, 4, 0.55);

  ${mobile} {
    font-size: 0.81rem;
    line-height: 1.4;
    text-shadow: 0 1px 12px rgba(15, 8, 4, 0.52);
  }
`;

const CommissionDock = styled.div`
  justify-self: end;
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: min(416px, 100%);
  width: max-content;
  max-width: min(556px, 100%);
  padding: 11px 12px;
  background: rgba(34, 21, 15, 0.88);
  backdrop-filter: blur(16px);
  border: 1px solid rgba(206, 158, 86, 0.3);
  border-radius: 11px;
  box-shadow: ${salon.shadow};

  ${tablet} {
    justify-self: start;
    width: min(520px, 100%);
  }

  ${mobile} {
    min-width: 0;
    width: 100%;
    padding: 9px 10px;
    gap: 6px;
    background: rgba(28, 17, 12, 0.84);
  }
`;

const KeepsakeRow = styled.div`
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  background: rgba(24, 14, 10, 0.46);
  border: 1px solid rgba(206, 158, 86, 0.22);
  border-radius: 7px;
  overflow: hidden;

  ${mobile} {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
`;

const KeepsakeTab = styled("button", {
  shouldForwardProp: (prop) => prop !== "$active",
})<{ $active: boolean }>`
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 2px;
  padding: 7px 8px;
  background: ${(p) =>
    p.$active ? "rgba(206, 158, 86, 0.06)" : "transparent"};
  border: 0;
  box-shadow: ${(p) =>
    p.$active ? "inset 0 -1.5px 0 rgba(206, 158, 86, 0.65)" : "none"};
  color: ${(p) => (p.$active ? "#f2e5d3" : salon.inkSoft)};
  font-family: ${salon.sans};
  font-size: 0.74rem;
  font-weight: ${(p) => (p.$active ? 600 : 400)};
  cursor: pointer;
  white-space: nowrap;
  transition: color 0.15s ease, background 0.15s ease;

  &:not(:last-of-type)::after {
    content: "";
    position: absolute;
    right: 0;
    top: 22%;
    bottom: 22%;
    width: 1px;
    background: rgba(230, 217, 195, 0.14);
  }

  &:hover {
    color: #f2e5d3;
    background: rgba(230, 217, 195, 0.05);
  }

  &:focus-visible {
    outline: 2px solid ${salon.accent};
    outline-offset: -2px;
  }

  ${mobile} {
    padding: 5px 8px;
    border-bottom: 1px solid rgba(230, 217, 195, 0.11);

    &:not(:last-of-type)::after {
      display: none;
    }

    &:nth-of-type(odd) {
      border-right: 1px solid rgba(230, 217, 195, 0.11);
    }

    &:nth-of-type(n + 3) {
      border-bottom: 0;
    }
  }
`;

const TabPrice = styled("span", {
  shouldForwardProp: (prop) => prop !== "$active",
})<{ $active: boolean }>`
  font-family: ${salon.mono};
  font-size: 0.72rem;
  color: ${(p) => (p.$active ? salon.accent : salon.inkMuted)};
  font-variant-numeric: tabular-nums;
`;

const ToggleRow = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 8px;

  ${mobile} {
    display: grid;
    grid-template-columns: 1fr;
    gap: 5px;
  }
`;

const SegmentedGroup = styled.div`
  flex: 1 1 auto;
  display: flex;
  align-items: center;
  background: rgba(24, 14, 10, 0.54);
  border: 1px solid rgba(206, 158, 86, 0.22);
  border-radius: 7px;
  padding: 2px 3px;
  gap: 2px;

  ${mobile} {
    display: grid;
    grid-template-columns: 1fr auto 1fr;
  }
`;

const SegSlash = styled.span`
  color: rgba(230, 217, 195, 0.24);
  font-family: ${salon.sans};
  font-size: 0.68rem;
  line-height: 1;
  user-select: none;
  padding: 0 1px;
`;

const SegBtn = styled("button", {
  shouldForwardProp: (prop) => prop !== "$active" && prop !== "$tone",
})<{ $active: boolean; $tone: "metal" | "mode" }>`
  flex: 1 1 auto;
  border: 1px solid
    ${(p) =>
      p.$active && p.$tone === "metal"
        ? "rgba(206, 158, 86, 0.74)"
        : "transparent"};
  border-radius: 5px;
  padding: 4px 8px;
  background: ${(p) =>
    !p.$active
      ? "transparent"
      : p.$tone === "metal"
        ? "rgba(206, 158, 86, 0.14)"
        : "rgba(230, 217, 195, 0.09)"};
  color: ${(p) => (p.$active ? "#f2e5d3" : salon.inkSoft)};
  font-family: ${salon.sans};
  font-size: 0.71rem;
  font-weight: ${(p) => (p.$active ? 600 : 400)};
  cursor: pointer;
  white-space: nowrap;
  transition: background 0.15s ease, color 0.15s ease, border-color 0.15s ease;

  &:hover {
    color: #f2e5d3;
  }

  &:focus-visible {
    outline: 2px solid ${salon.accent};
    outline-offset: 1px;
  }
`;

const UploadCta = styled(Link)`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  width: 100%;
  height: 38px;
  padding: 0 18px;
  border: 0;
  border-radius: 7px;
  background: ${salon.accent};
  color: ${salon.accentInk};
  font-family: ${salon.sans};
  font-size: 0.85rem;
  font-weight: 600;
  letter-spacing: 0.01em;
  text-decoration: none;
  cursor: pointer;
  white-space: nowrap;
  transition: background 0.18s ease, transform 0.15s ease, box-shadow 0.18s ease;

  &:hover {
    background: ${salon.accentHover};
    transform: translateY(-1px);
    box-shadow: ${salon.shadowSm};
  }

  &:active {
    transform: translateY(0);
  }

  &:focus-visible {
    outline: 2px solid ${salon.ink};
    outline-offset: 2px;
  }
`;

const CollectionBar = styled.a`
  position: relative;
  z-index: 6;
  height: 48px;
  width: 100%;
  padding: 0 clamp(24px, 4.9vw, 66px);
  display: flex;
  align-items: center;
  justify-content: flex-start;
  background: ${salon.bg};
  border-top: 1px solid ${salon.lineStrong};
  font-family: ${salon.mono};
  font-size: 0.72rem;
  letter-spacing: 0.13em;
  color: ${salon.accent};
  transition: color 0.15s ease;

  &:hover {
    color: #f2e5d3;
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
 * Builds cached offscreen metallic helper canvases from medallion-blank.png once
 * on load:
 * - steelBlank: cool brushed stainless-steel reverse/blank matching medallion-steel.png
 * - brassEdge & steelEdge: alpha-matched metallic rim profiles extruded during 3D coin turns
 */
function buildMetallicHelpers(blankImg: HTMLImageElement): {
  steelBlank: HTMLCanvasElement;
  brassEdge: HTMLCanvasElement;
  steelEdge: HTMLCanvasElement;
} {
  const size = 512;

  // 1. Cool brushed stainless-steel blank (preserves exact brushed wood-lit luminance)
  const steelBlank = document.createElement("canvas");
  steelBlank.width = size;
  steelBlank.height = size;
  const sbCtx = steelBlank.getContext("2d");
  if (sbCtx) {
    sbCtx.drawImage(blankImg, 0, 0, size, size);
    try {
      const imgData = sbCtx.getImageData(0, 0, size, size);
      const data = imgData.data;
      for (let i = 0; i < data.length; i += 4) {
        if (data[i + 3] === 0) continue;
        const lum = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
        // Subtle warm-neutral brushed steel curve matching medallion-steel.png
        const base = Math.min(255, lum * 1.04 + 4);
        data[i] = Math.min(255, Math.round(base * 0.99));
        data[i + 1] = Math.min(255, Math.round(base * 0.985));
        data[i + 2] = Math.min(255, Math.round(base * 0.965));
      }
      sbCtx.putImageData(imgData, 0, 0);
    } catch {
      // Fallback: keep unmodified canvas if pixel access is unavailable
    }
  }

  // 2. Alpha-matched brushed metallic rim extrusion plates
  const makeEdgePlate = (stops: [number, string][]): HTMLCanvasElement => {
    const c = document.createElement("canvas");
    c.width = size;
    c.height = size;
    const g = c.getContext("2d");
    if (!g) return c;
    g.drawImage(blankImg, 0, 0, size, size);
    g.globalCompositeOperation = "source-in";
    const grad = g.createLinearGradient(0, 0, 0, size);
    for (const [offset, color] of stops) {
      grad.addColorStop(offset, color);
    }
    g.fillStyle = grad;
    g.fillRect(0, 0, size, size);
    g.globalCompositeOperation = "source-over";
    return c;
  };

  const brassEdge = makeEdgePlate([
    [0, "#634620"],
    [0.24, "#b88a45"],
    [0.44, "#efd59b"],
    [0.62, "#9a6f31"],
    [0.84, "#5d3f19"],
    [1, "#3d270e"],
  ]);

  const steelEdge = makeEdgePlate([
    [0, "#4e4d49"],
    [0.24, "#9d9c97"],
    [0.44, "#e6e5e0"],
    [0.62, "#878681"],
    [0.84, "#4b4a46"],
    [1, "#2f2e2b"],
  ]);

  return { steelBlank, brassEdge, steelEdge };
}

/**
 * Draws delicate gold-leaf studio proofing contour arcs linking the pet
 * photograph on the left side of the paulownia tray to the solid-metal
 * medallion on the right during Stage 02 (Studio Proof), leaving the top
 * brass bail unobstructed.
 */
function drawProofGuides(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  alpha: number,
  drawRatio: number
) {
  if (alpha <= 0.01 || drawRatio <= 0.01) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.lineCap = "round";

  const haloR = radius * 1.075;

  // Split gold-leaf perimeter halo leaving top brass bail (-116deg to -64deg) completely clear
  ctx.strokeStyle = "rgba(218, 174, 102, 0.74)";
  ctx.lineWidth = Math.max(1.05, radius * 0.0105);

  // Right-to-bottom sweep (-64deg -> +132deg)
  const rightStart = -Math.PI * 0.355;
  const rightEnd = rightStart + Math.PI * 1.09 * drawRatio;
  ctx.beginPath();
  ctx.arc(cx, cy, haloR, rightStart, rightEnd);
  ctx.stroke();

  // Lower-left-to-upper-left sweep (+160deg -> +244deg / -116deg)
  if (drawRatio > 0.25) {
    const leftRatio = smoothstep(0.25, 1, drawRatio);
    const leftStart = Math.PI * 0.89;
    const leftEnd = leftStart + Math.PI * 0.465 * leftRatio;
    ctx.beginPath();
    ctx.arc(cx, cy, haloR, leftStart, leftEnd);
    ctx.stroke();
  }

  // Graceful upper proof curve linking the pet photo corner to the medallion's outer upper-left rim
  ctx.strokeStyle = "rgba(218, 174, 102, 0.64)";
  ctx.lineWidth = Math.max(0.95, radius * 0.0088);
  const startX = cx - radius * 2.08;
  const startY = cy - radius * 0.6;
  const ctrlX = cx - radius * 1.48;
  const ctrlY = cy - radius * 1.06;
  const endX = cx - radius * 1.05;
  const endY = cy - radius * 0.42;
  ctx.beginPath();
  ctx.moveTo(startX, startY);
  ctx.quadraticCurveTo(
    ctrlX,
    ctrlY,
    startX + (endX - startX) * drawRatio,
    startY + (endY - startY) * drawRatio
  );
  ctx.stroke();

  // Delicate lower-left alignment filament across the lit paulownia bed between photo and rim
  if (drawRatio > 0.4) {
    const lowAlpha = smoothstep(0.4, 1, drawRatio) * alpha;
    ctx.globalAlpha = lowAlpha;
    ctx.strokeStyle = "rgba(218, 174, 102, 0.46)";
    ctx.beginPath();
    ctx.moveTo(cx - radius * 1.46, cy + radius * 0.86);
    ctx.quadraticCurveTo(
      cx - radius * 1.15,
      cy + radius * 0.96,
      cx - radius * 0.86,
      cy + radius * 0.78
    );
    ctx.stroke();
  }

  ctx.restore();
}

export function Hero() {
  const t = useTranslations("hero");
  const { designMode, setDesignMode } = useCart();

  const [selectedSlug, setSelectedSlug] = useState<string>("collar-tags");
  const [selectedMetal, setSelectedMetal] = useState<MetalKey>("brass");
  const [activeStage, setActiveStage] = useState<StageKey>("proof");

  const runwayRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const visualRef = useRef<HTMLDivElement>(null);
  const railFillRef = useRef<HTMLSpanElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Refs shared with the on-demand 60fps requestAnimationFrame loop (zero React re-renders per frame).
  const targetPRef = useRef<number>(0.34); // Opens on Stage 02 Studio Proof
  const currentPRef = useRef<number>(0.34);
  const manualOverrideRef = useRef<number | null>(null);
  const metalTargetRef = useRef<number>(1); // 1 = Golden Brass, 0 = Stainless Steel
  const metalMixRef = useRef<number>(1);
  const platesLoadedRef = useRef<boolean>(false);
  const engagedRef = useRef<boolean>(false);
  const visibleRef = useRef<boolean>(false);
  const lastStageRef = useRef<StageKey>("proof");
  const kickRenderRef = useRef<(() => void) | null>(null);
  const imgsRef = useRef<{
    desktopBase: HTMLImageElement | null;
    mobileBase: HTMLImageElement | null;
    blank: HTMLImageElement | null;
    brass: HTMLImageElement | null;
    steel: HTMLImageElement | null;
    steelBlank: HTMLCanvasElement | null;
    brassEdge: HTMLCanvasElement | null;
    steelEdge: HTMLCanvasElement | null;
  }>({
    desktopBase: null,
    mobileBase: null,
    blank: null,
    brass: null,
    steel: null,
    steelBlank: null,
    brassEdge: null,
    steelEdge: null,
  });

  useEffect(() => {
    const nextTarget = selectedMetal === "brass" ? 1 : 0;
    if (metalTargetRef.current !== nextTarget) {
      metalTargetRef.current = nextTarget;
      engagedRef.current = true;
      kickRenderRef.current?.();
    }
  }, [selectedMetal]);

  // Preload and decode the viewport-appropriate paulownia tray base plus the
  // 3 pixel-registered medallion plates quietly without swapping resting load.
  useEffect(() => {
    let cancelled = false;

    const loadImage = (src: string): Promise<HTMLImageElement | null> =>
      new Promise((resolve) => {
        const img = new Image();
        img.decoding = "async";
        const finish = () => resolve(img);
        img.onload = () => {
          if (typeof img.decode === "function") {
            img.decode().then(finish, finish);
          } else {
            finish();
          }
        };
        img.onerror = () => resolve(null);
        img.src = src;
      });

    const isNarrowAtMount =
      typeof window !== "undefined" && window.innerWidth <= 720;
    const primaryBaseKey = isNarrowAtMount ? "mobileBase" : "desktopBase";
    const primaryBaseSrc = isNarrowAtMount
      ? "/urushi/kiri-tray-mobile-base.png"
      : "/urushi/kiri-tray-base.png";
    const secondaryBaseKey = isNarrowAtMount ? "desktopBase" : "mobileBase";
    const secondaryBaseSrc = isNarrowAtMount
      ? "/urushi/kiri-tray-base.png"
      : "/urushi/kiri-tray-mobile-base.png";

    Promise.all([
      loadImage(primaryBaseSrc),
      loadImage("/urushi/medallion-blank.png"),
      loadImage("/urushi/medallion-brass.png"),
      loadImage("/urushi/medallion-steel.png"),
    ]).then(([primaryBase, blank, brass, steel]) => {
      if (cancelled || !primaryBase || !blank || !brass || !steel) return;
      imgsRef.current[primaryBaseKey] = primaryBase;
      imgsRef.current.blank = blank;
      imgsRef.current.brass = brass;
      imgsRef.current.steel = steel;
      const helpers = buildMetallicHelpers(blank);
      imgsRef.current.steelBlank = helpers.steelBlank;
      imgsRef.current.brassEdge = helpers.brassEdge;
      imgsRef.current.steelEdge = helpers.steelEdge;
      platesLoadedRef.current = true;

      if (engagedRef.current) {
        kickRenderRef.current?.();
      }

      // Quietly fetch the alternate orientation plate in case viewport crosses 720px
      loadImage(secondaryBaseSrc).then((altBase) => {
        if (!cancelled && altBase) {
          imgsRef.current[secondaryBaseKey] = altBase;
          if (engagedRef.current) {
            kickRenderRef.current?.();
          }
        }
      });
    });

    return () => {
      cancelled = true;
    };
  }, []);

  // Sync scroll progress inside the sticky runway on both desktop and full-screen mobile.
  useEffect(() => {
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;

    function handleScroll() {
      const el = runwayRef.current;
      if (!el) return;
      if (window.scrollY <= 1 && !engagedRef.current) return;

      const rect = el.getBoundingClientRect();
      const stageH =
        stageRef.current?.offsetHeight ??
        Math.min(window.innerHeight - 56, 860);
      const totalTravel = Math.max(1, el.offsetHeight - stageH);
      const scrolled = Math.max(0, 56 - rect.top);

      if (scrolled > 14 && manualOverrideRef.current !== null) {
        manualOverrideRef.current = null;
      }

      if (manualOverrideRef.current !== null) return;

      const rawS = clamp01(scrolled / totalTravel);
      // Hold Stage 04 Heirloom calmly over the final ~8% before releasing into Shop
      const pacedS = clamp01(rawS / 0.92);
      const nextTarget = 0.34 + pacedS * 0.66;
      if (
        Math.abs(nextTarget - targetPRef.current) > 0.0004 ||
        engagedRef.current
      ) {
        targetPRef.current = nextTarget;
        engagedRef.current = true;
        kickRenderRef.current?.();
      }
    }

    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // On-demand damped 60fps Canvas composition loop: activates only after scroll
  // or user interaction, paints synchronously before revealing opacity, and
  // rests cleanly at zero frames once interpolation settles.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    let rafId = 0;

    function resize() {
      if (!canvas) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(1, Math.round(canvas.clientWidth * dpr));
      const h = Math.max(1, Math.round(canvas.clientHeight * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
    }

    function drawMedallion3D(
      c: CanvasRenderingContext2D,
      opts: {
        cx: number;
        cy: number;
        drawSize: number;
        yawRad: number;
        tiltRad: number;
        lift: number;
        brassWeight: number;
        alpha: number;
        shadowStrength?: number;
        etchReveal?: number;
        sheenPhase?: number;
        sheenPeak?: number;
      }
    ) {
      const {
        blank,
        brass,
        steel,
        steelBlank,
        brassEdge,
        steelEdge,
      } = imgsRef.current;
      if (!blank || !brass || !steel || opts.alpha <= 0.005) return;

      const {
        cx,
        cy,
        drawSize,
        yawRad,
        tiltRad,
        lift,
        brassWeight,
        alpha,
        shadowStrength = 1,
        etchReveal = 1,
        sheenPhase = 0,
        sheenPeak = 0.28,
      } = opts;

      const discR = drawSize * 0.43;
      const cosY = Math.cos(yawRad);
      const sinY = Math.sin(yawRad);
      const absCos = Math.abs(cosY);
      const absSin = Math.abs(sinY);
      const isFront = cosY >= 0;
      const faceScaleX = Math.max(0.048, absCos);

      c.save();
      c.globalAlpha = alpha;
      c.translate(cx, cy);

      // 1. Dynamic wood-bed contact shadow: tight at rest, softer & offset as medallion lifts/turns
      if (shadowStrength > 0.01) {
        const shOffX = discR * (0.08 + 0.16 * lift);
        const shOffY = discR * (0.14 + 0.25 * lift);
        const shRadius = discR * (1.18 + 0.2 * lift);
        const shScaleX = 0.5 + 0.5 * absCos;
        const baseShadow = (0.56 - 0.18 * lift) * shadowStrength;

        c.save();
        c.translate(shOffX, shOffY);
        c.scale(shScaleX, 1);
        const shGrad = c.createRadialGradient(
          0,
          0,
          shRadius * 0.39,
          0,
          0,
          shRadius
        );
        shGrad.addColorStop(0, `rgba(26, 14, 7, ${baseShadow})`);
        shGrad.addColorStop(0.68, `rgba(26, 14, 7, ${baseShadow * 0.43})`);
        shGrad.addColorStop(1, "rgba(26, 14, 7, 0)");
        c.fillStyle = shGrad;
        c.beginPath();
        c.arc(0, 0, shRadius, 0, Math.PI * 2);
        c.fill();
        c.restore();
      }

      // Subtle sculptural pendulum tilt (portrait always stays upright)
      if (Math.abs(tiltRad) > 0.0005) {
        c.rotate(tiltRad);
      }

      // 2. Machined solid-metal 3D coin rim extrusion visible while turning around Y-axis
      if (absSin > 0.025 && brassEdge && steelEdge) {
        const rimThickness = drawSize * 0.054 * absSin;
        const rimDir = sinY >= 0 ? -1 : 1;
        const slices = 12;

        for (let i = slices; i >= 1; i--) {
          const offsetX = rimDir * rimThickness * (i / slices);
          c.save();
          c.translate(offsetX, 0);
          c.scale(faceScaleX, 1);
          if (brassWeight < 0.998) {
            c.drawImage(
              steelEdge,
              -drawSize * 0.5,
              -drawSize * 0.535,
              drawSize,
              drawSize
            );
          }
          if (brassWeight > 0.002) {
            c.globalAlpha = alpha * brassWeight;
            c.drawImage(
              brassEdge,
              -drawSize * 0.5,
              -drawSize * 0.535,
              drawSize,
              drawSize
            );
          }
          c.restore();
        }
      }

      // 3. Foreshortened solid-metal face (engraved front or solid brushed metal back)
      c.save();
      c.scale(faceScaleX, 1);

      const drawBrushedBlank = () => {
        if (brassWeight < 0.998 && steelBlank) {
          c.drawImage(
            steelBlank,
            -drawSize * 0.5,
            -drawSize * 0.535,
            drawSize,
            drawSize
          );
        }
        if (brassWeight > 0.002) {
          const prev = c.globalAlpha;
          c.globalAlpha = prev * brassWeight;
          c.drawImage(
            blank,
            -drawSize * 0.5,
            -drawSize * 0.535,
            drawSize,
            drawSize
          );
          c.globalAlpha = prev;
        }
      };

      const drawEngravedFace = () => {
        if (brassWeight < 0.998) {
          c.drawImage(
            steel,
            -drawSize * 0.5,
            -drawSize * 0.535,
            drawSize,
            drawSize
          );
        }
        if (brassWeight > 0.002) {
          const prev = c.globalAlpha;
          c.globalAlpha = prev * brassWeight;
          c.drawImage(
            brass,
            -drawSize * 0.5,
            -drawSize * 0.535,
            drawSize,
            drawSize
          );
          c.globalAlpha = prev;
        }
      };

      if (isFront) {
        if (etchReveal < 0.995) {
          drawBrushedBlank();
          if (etchReveal > 0.004) {
            const sweepX = -discR * 1.35 + discR * 2.7 * etchReveal;
            c.save();
            c.beginPath();
            c.moveTo(-drawSize, -drawSize);
            c.lineTo(sweepX + discR * 0.22, -drawSize);
            c.lineTo(sweepX - discR * 0.22, drawSize);
            c.lineTo(-drawSize, drawSize);
            c.closePath();
            c.clip();
            drawEngravedFace();

            if (etchReveal > 0.02 && etchReveal < 0.98) {
              const beamAlpha = Math.sin(etchReveal * Math.PI) * 0.65;
              c.strokeStyle = `rgba(232, 191, 118, ${beamAlpha})`;
              c.lineWidth = Math.max(1.4, discR * 0.015);
              c.beginPath();
              c.moveTo(sweepX + discR * 0.22, -discR * 1.05);
              c.lineTo(sweepX - discR * 0.22, discR * 1.05);
              c.stroke();
            }
            c.restore();
          }
        } else {
          drawEngravedFace();
        }
      } else {
        // Solid brushed metal reverse side visible during mid-turn (90deg -> 270deg)
        drawBrushedBlank();
      }

      // Exact disc bevel ellipse inside the 1024x1024 medallion plates so specular
      // reflections never bleed past the top rim beside the bail.
      const faceCx = -drawSize * 0.008;
      const faceCy = drawSize * 0.024;
      const faceRx = drawSize * 0.416;
      const faceRy = drawSize * 0.352;

      // 4. Grazing candlelit reflection sweeping across the metal face as yaw turns
      if (absSin > 0.06 || !isFront) {
        const turnLight = !isFront
          ? 0.2 + 0.14 * absCos
          : Math.pow(absSin, 1.35) * 0.3;
        const bandCenter = faceCx + sinY * faceRx * 0.92;
        c.save();
        c.beginPath();
        c.ellipse(faceCx, faceCy, faceRx, faceRy, 0, 0, Math.PI * 2);
        c.clip();
        const gleamGrad = c.createLinearGradient(
          bandCenter - faceRx * 0.68,
          faceCy - faceRy,
          bandCenter + faceRx * 0.68,
          faceCy + faceRy
        );
        const tint =
          brassWeight >= 0.5 ? "255, 240, 206" : "245, 247, 252";
        gleamGrad.addColorStop(0, `rgba(${tint}, 0)`);
        gleamGrad.addColorStop(0.5, `rgba(${tint}, ${turnLight})`);
        gleamGrad.addColorStop(1, `rgba(${tint}, 0)`);
        c.fillStyle = gleamGrad;
        c.fillRect(
          faceCx - faceRx,
          faceCy - faceRy,
          faceRx * 2,
          faceRy * 2
        );
        c.restore();
      }

      // 5. Optional finishing diagonal bevel sheen across the engraved portrait
      if (isFront && sheenPhase > 0.01 && sheenPhase < 0.99) {
        const sheenAlpha = Math.sin(sheenPhase * Math.PI) * sheenPeak;
        const sheenX = faceCx - faceRx * 1.35 + faceRx * 2.7 * sheenPhase;
        c.save();
        c.beginPath();
        c.ellipse(faceCx, faceCy, faceRx, faceRy, 0, 0, Math.PI * 2);
        c.clip();
        const grad = c.createLinearGradient(
          sheenX - faceRx * 0.48,
          faceCy - faceRy,
          sheenX + faceRx * 0.48,
          faceCy + faceRy
        );
        grad.addColorStop(0, "rgba(255, 240, 212, 0)");
        grad.addColorStop(0.5, `rgba(255, 240, 212, ${sheenAlpha})`);
        grad.addColorStop(1, "rgba(255, 240, 212, 0)");
        c.fillStyle = grad;
        c.fillRect(
          faceCx - faceRx,
          faceCy - faceRy,
          faceRx * 2,
          faceRy * 2
        );
        c.restore();
      }

      c.restore(); // end faceScaleX
      c.restore(); // end medallion transform
    }

    function paintCurrentFrame() {
      if (!canvas || !ctx || !platesLoadedRef.current || !engagedRef.current) {
        return false;
      }
      const isNarrow = canvas.clientWidth <= 720;
      const base = isNarrow
        ? (imgsRef.current.mobileBase ?? imgsRef.current.desktopBase)
        : (imgsRef.current.desktopBase ?? imgsRef.current.mobileBase);
      const { blank, brass, steel } = imgsRef.current;
      if (!base || !blank || !brass || !steel) return false;

      resize();

      const target = targetPRef.current;
      const mTarget = metalTargetRef.current;
      if (reduced) {
        currentPRef.current = target;
        metalMixRef.current = mTarget;
      } else {
        currentPRef.current += (target - currentPRef.current) * 0.092;
        if (Math.abs(target - currentPRef.current) < 0.0004) {
          currentPRef.current = target;
        }
        metalMixRef.current += (mTarget - metalMixRef.current) * 0.14;
        if (Math.abs(mTarget - metalMixRef.current) < 0.001) {
          metalMixRef.current = mTarget;
        }
      }

      const p = currentPRef.current;
      const brassWeight = metalMixRef.current;

      if (railFillRef.current) {
        railFillRef.current.style.transform = isNarrow
          ? `scaleX(${clamp01(p)})`
          : `scaleY(${clamp01(p)})`;
      }

      const nextStage: StageKey =
        p < 0.17
          ? "photo"
          : p < 0.46
            ? "proof"
            : p < 0.76
              ? "engraving"
              : "heirloom";
      if (nextStage !== lastStageRef.current) {
        lastStageRef.current = nextStage;
        setActiveStage(nextStage);
      }

      const cw = canvas.width;
      const ch = canvas.height;
      ctx.clearRect(0, 0, cw, ch);

      // Compute object-fit: cover rect matching FallbackPlate (50% 50%) on both desktop and mobile
      const imgAspect = base.naturalWidth / base.naturalHeight;
      const canvasAspect = cw / ch;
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

      // Stage timing curves
      const etchReveal = smoothstep(0.02, 0.32, p);
      const proofLinesDraw = smoothstep(0.08, 0.34, p);
      const proofLinesFade = 1 - smoothstep(0.35, 0.44, p);

      // Stage 03 Engraving: weighted 360deg Y-axis luxury coin turn + sculptural lift
      const turnLinear = clamp01((p - 0.35) / 0.37);
      const turnEased = smoothstep(0.35, 0.72, p);
      const turnLift = reduced ? 0 : Math.sin(turnLinear * Math.PI);
      const turnYaw = reduced ? 0 : turnEased * Math.PI * 2;
      const turnSway = reduced ? 0 : Math.sin(turnEased * Math.PI * 2) * 0.055;
      const sheenFinish = reduced ? 0 : smoothstep(0.58, 0.74, p);

      // Stage 04 Heirloom: continuous twin-metal emergence (zero instant color pop)
      const twinRaw = smoothstep(0.72, 0.98, p);
      const twinSplit = 1 - Math.pow(1 - twinRaw, 2.2);

      // Deliberate candlelit camera breathing: zooms gently during Stage 03 inspection,
      // then opens slightly to frame both heirloom metals cleanly in Stage 04.
      const camInspect = smoothstep(0.35, 0.66, p) - smoothstep(0.72, 0.96, p) * 0.45;
      const camZoom = reduced
        ? 1
        : 1 + camInspect * (isNarrow ? 0.085 : 0.068);
      const pivotX = cw * 0.5;
      const pivotY = isNarrow ? ch * 0.29 : ch * 0.46;

      ctx.save();
      ctx.translate(pivotX, pivotY);
      ctx.scale(camZoom, camZoom);
      ctx.translate(-pivotX, -pivotY);

      ctx.drawImage(base, ox, oy, coverW, coverH);

      // Registered resting medallion center & scale inside the pale paulownia tray
      const restCx = isNarrow ? ox + coverW * 0.692 : ox + coverW * 0.576;
      const restCy = isNarrow ? oy + coverH * 0.298 : oy + coverH * 0.326;
      const baseDrawSize = isNarrow ? coverW * 0.388 : coverH * 0.312;
      const discRadius = baseDrawSize * 0.43;

      if (twinSplit > 0.001) {
        // STAGE 04: Continuous Twin Heirloom Orbit — real Brass stays Brass, real Steel stays Steel.
        // Companion emerges smoothly from alpha 0 behind the active medallion (zero color pop).
        const companionAlpha = smoothstep(0.0, 0.34, twinSplit);
        const companionShadow = smoothstep(0.06, 0.5, twinSplit) * 0.92;
        const companionYaw = reduced
          ? 0
          : -0.58 * (1 - smoothstep(0.04, 0.86, twinSplit));
        const swap = smoothstep(0, 1, brassWeight);
        const swapArc = Math.sin(swap * Math.PI) * discRadius * 0.24 * twinSplit;

        // Target front-right and back-left slots tuned separately for landscape desktop vs portrait mobile
        const frontSlotX = isNarrow
          ? lerp(restCx, ox + coverW * 0.635, twinSplit)
          : restCx + discRadius * 0.46 * twinSplit;
        const frontSlotY = isNarrow
          ? lerp(restCy, oy + coverH * 0.298, twinSplit)
          : restCy + discRadius * 0.16 * twinSplit;
        const backSlotX = isNarrow
          ? lerp(restCx, ox + coverW * 0.365, twinSplit)
          : restCx - discRadius * 0.66 * twinSplit;
        const backSlotY = isNarrow
          ? lerp(restCy, oy + coverH * 0.266, twinSplit)
          : restCy - discRadius * 0.14 * twinSplit;

        const frontScale = isNarrow
          ? 1 + 0.055 * twinSplit
          : 1 - 0.055 * twinSplit;
        const backScale = isNarrow
          ? 0.86 + 0.15 * twinSplit
          : 0.85 + 0.075 * twinSplit;

        const frontTilt = 0.062 * twinSplit;
        const backTilt = -0.082 * twinSplit;

        // Physical Golden Brass medallion smoothly glides between back-left (swap=0) and front-right (swap=1)
        const brassX = lerp(backSlotX, frontSlotX, swap);
        const brassY = lerp(backSlotY, frontSlotY, swap) - swapArc;
        const brassScale = lerp(backScale, frontScale, swap);
        const brassTilt = lerp(backTilt, frontTilt, swap);
        const brassAlpha = Math.max(brassWeight, companionAlpha);
        const brassShadow = lerp(companionShadow, 1, swap);
        const brassYaw = lerp(companionYaw, 0, swap);

        // Physical Stainless Steel medallion glides smoothly in opposition (front-right when swap=0 -> back-left when swap=1)
        const steelX = lerp(frontSlotX, backSlotX, swap);
        const steelY = lerp(frontSlotY, backSlotY, swap) + swapArc;
        const steelScale = lerp(frontScale, backScale, swap);
        const steelTilt = lerp(frontTilt, backTilt, swap);
        const steelAlpha = Math.max(1 - brassWeight, companionAlpha);
        const steelShadow = lerp(1, companionShadow, swap);
        const steelYaw = lerp(0, companionYaw, swap);

        const drawBrassDisc = () =>
          drawMedallion3D(ctx, {
            cx: brassX,
            cy: brassY,
            drawSize: baseDrawSize * brassScale,
            yawRad: brassYaw,
            tiltRad: brassTilt,
            lift: 0.06 * twinSplit,
            brassWeight: 1,
            alpha: brassAlpha,
            shadowStrength: brassShadow,
          });

        const drawSteelDisc = () =>
          drawMedallion3D(ctx, {
            cx: steelX,
            cy: steelY,
            drawSize: baseDrawSize * steelScale,
            yawRad: steelYaw,
            tiltRad: steelTilt,
            lift: 0.06 * twinSplit,
            brassWeight: 0,
            alpha: steelAlpha,
            shadowStrength: steelShadow,
          });

        // Foreground disc always paints on top; z-handoff occurs gracefully mid-orbit while arcs separate
        if (swap >= 0.5) {
          drawSteelDisc();
          drawBrassDisc();
        } else {
          drawBrassDisc();
          drawSteelDisc();
        }
      } else {
        // STAGE 01 -> 02 -> 03: Resting proof -> Portrait Spotlight & weighted 360deg horological coin turn
        const stage1Cant = reduced ? 0 : -0.13 * (1 - etchReveal);

        // On mobile, lift the medallion right into center-stage portrait spotlight during Stage 03 turn;
        // on desktop, lift smoothly upward-left toward optical balance.
        const spotCx = isNarrow
          ? lerp(restCx, ox + coverW * 0.5, turnLift)
          : lerp(restCx, ox + coverW * 0.548, turnLift);
        const spotCy = isNarrow
          ? lerp(restCy, oy + coverH * 0.258, turnLift)
          : lerp(restCy, oy + coverH * 0.306, turnLift);
        const spotScale = isNarrow
          ? 1 + 0.28 * turnLift
          : 1 + 0.13 * turnLift;

        drawMedallion3D(ctx, {
          cx: spotCx,
          cy: spotCy,
          drawSize: baseDrawSize * spotScale,
          yawRad: turnYaw,
          tiltRad: stage1Cant + turnSway,
          lift: turnLift,
          brassWeight,
          alpha: 1,
          shadowStrength: 1,
          etchReveal,
          sheenPhase: sheenFinish,
          sheenPeak: 0.32,
        });

        // Delicate gold-leaf proofing curves connecting photo & medallion during Stage 02
        drawProofGuides(
          ctx,
          restCx,
          restCy,
          discRadius,
          proofLinesFade,
          proofLinesDraw
        );
      }

      ctx.restore();

      // Reveal canvas synchronously only after a complete frame has been painted
      if (!visibleRef.current) {
        visibleRef.current = true;
        canvas.style.opacity = "1";
      }

      return (
        Math.abs(target - currentPRef.current) > 0.0004 ||
        Math.abs(mTarget - metalMixRef.current) > 0.001
      );
    }

    function step() {
      rafId = 0;
      const needsMore = paintCurrentFrame();
      if (needsMore) {
        rafId = window.requestAnimationFrame(step);
      }
    }

    function kickRender() {
      if (!platesLoadedRef.current || !engagedRef.current) return;
      if (rafId) return;
      const needsMore = paintCurrentFrame();
      if (needsMore) {
        rafId = window.requestAnimationFrame(step);
      }
    }

    function handleResize() {
      if (visibleRef.current) {
        paintCurrentFrame();
      }
    }

    kickRenderRef.current = kickRender;
    if (platesLoadedRef.current && engagedRef.current) {
      kickRender();
    }

    window.addEventListener("resize", handleResize);
    return () => {
      kickRenderRef.current = null;
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", handleResize);
    };
  }, []);

  const handleStageSelect = useCallback((stage: StageKey, progress: number) => {
    manualOverrideRef.current = progress;
    targetPRef.current = progress;
    setActiveStage(stage);
    engagedRef.current = true;
    kickRenderRef.current?.();
  }, []);

  const metalLabel =
    selectedMetal === "steel" ? "Stainless steel" : "Golden brass";
  const commissionHref = `/shop/${selectedSlug}?metal=${encodeURIComponent(metalLabel)}#upload`;

  return (
    <HeroRunway ref={runwayRef} aria-label={t("eyebrow")}>
      <StickyStage ref={stageRef}>
        <VisualLayer ref={visualRef}>
          <FallbackPicture>
            <source
              media="(max-width: 720px)"
              srcSet="/urushi/kiri-hero-mobile-fallback.png"
            />
            <FallbackPlate
              src="/urushi/kiri-hero-fallback.png"
              alt={t("lead")}
              fetchPriority="high"
            />
          </FallbackPicture>
          <StageCanvas ref={canvasRef} aria-hidden="true" />
        </VisualLayer>

        <BottomScrim aria-hidden="true" />

        <ChapterRail role="tablist" aria-label="Atelier crafting stages">
          <RailProgressFill ref={railFillRef} aria-hidden="true" />
          {STAGES.map((stage) => {
            const isActive = activeStage === stage.key;
            return (
              <ChapterBtn
                key={stage.key}
                type="button"
                role="tab"
                aria-selected={isActive}
                $active={isActive}
                onClick={() => handleStageSelect(stage.key, stage.progress)}
              >
                <ChapterNum $active={isActive}>
                  {isActive ? <MobileSealDot aria-hidden="true" /> : null}
                  <span>{t(`stages.${stage.key}.num`)}</span>
                </ChapterNum>
                <ChapterLabel $active={isActive}>
                  {t(`stages.${stage.key}.label`)}
                </ChapterLabel>
                <CordNode $active={isActive} aria-hidden="true">
                  {isActive ? <MizuhikiKnotIcon width={20} height={36} /> : null}
                </CordNode>
              </ChapterBtn>
            );
          })}
          <RailScrollHint href="#shop" $dim={activeStage === "heirloom"}>
            <span>{t("scrollHint")}</span>
            <ArrowDownIcon size={12} />
          </RailScrollHint>
        </ChapterRail>

        <LowerOverlay>
          <HeroCopy>
            <Headline>
              {t("titleLine1")}
              <br />
              {t("titleLine2")}
            </Headline>
            <LeadCopy>{t("lead")}</LeadCopy>
          </HeroCopy>

          <CommissionDock>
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
                    <TabPrice $active={isSelected}>${item.price}</TabPrice>
                  </KeepsakeTab>
                );
              })}
            </KeepsakeRow>

            <ToggleRow>
              <SegmentedGroup role="group" aria-label={t("dock.metalAria")}>
                <SegBtn
                  type="button"
                  $active={selectedMetal === "steel"}
                  $tone="metal"
                  aria-pressed={selectedMetal === "steel"}
                  onClick={() => setSelectedMetal("steel")}
                >
                  {t("dock.steel")}
                </SegBtn>
                <SegSlash aria-hidden="true">/</SegSlash>
                <SegBtn
                  type="button"
                  $active={selectedMetal === "brass"}
                  $tone="metal"
                  aria-pressed={selectedMetal === "brass"}
                  onClick={() => setSelectedMetal("brass")}
                >
                  {t("dock.brass")}
                </SegBtn>
              </SegmentedGroup>

              <SegmentedGroup role="group" aria-label={t("dock.modeAria")}>
                <SegBtn
                  type="button"
                  $active={designMode === "preview"}
                  $tone="mode"
                  aria-pressed={designMode === "preview"}
                  onClick={() => setDesignMode("preview")}
                >
                  {t("dock.designWithUs")}
                </SegBtn>
                <SegSlash aria-hidden="true">/</SegSlash>
                <SegBtn
                  type="button"
                  $active={designMode === "skip"}
                  $tone="mode"
                  aria-pressed={designMode === "skip"}
                  onClick={() => setDesignMode("skip")}
                >
                  {t("dock.leaveItToUs")}
                </SegBtn>
              </SegmentedGroup>
            </ToggleRow>

            <UploadCta
              href={commissionHref}
              onClick={() => setDesignMode(designMode)}
            >
              <CameraIcon size={15} />
              <span>{t("ctaPrimary")}</span>
            </UploadCta>
          </CommissionDock>
        </LowerOverlay>

        <CollectionBar href="#shop">
          <span>{t("collectionIndex")}</span>
        </CollectionBar>
      </StickyStage>
    </HeroRunway>
  );
}
