"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import styled from "@emotion/styled";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { useCart } from "@/components/hooks/useCart";
import {
  ArrowDownIcon,
  CameraIcon,
  ChevronDownIcon,
  MizuhikiKnotIcon,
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

// Extended sticky scroll runway driving continuous 60fps horological canvas
// interpolation across both desktop (+1900px) and full-screen mobile (+1650px).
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
  inset: 0 0 44px 0;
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

// Warm roasted-chestnut lacquer scrim framing top mobile chapters and bottom
// typography/dock while leaving the central sculptural medallion completely clear.
const BottomScrim = styled.div`
  position: absolute;
  inset: 0 0 44px 0;
  pointer-events: none;
  background: linear-gradient(
    180deg,
    rgba(33, 21, 16, 0.16) 0%,
    rgba(33, 21, 16, 0) 24%,
    rgba(33, 21, 16, 0.1) 56%,
    rgba(33, 21, 16, 0.82) 85%,
    rgba(33, 21, 16, 0.96) 100%
  );

  ${mobile} {
    inset: 0;
    background: linear-gradient(
      180deg,
      rgba(25, 14, 9, 0.74) 0%,
      rgba(25, 14, 9, 0.2) 13%,
      rgba(25, 14, 9, 0) 25%,
      rgba(25, 14, 9, 0) 61%,
      rgba(25, 14, 9, 0.68) 77%,
      rgba(33, 21, 16, 0.94) 93%,
      rgba(33, 21, 16, 0.98) 100%
    );
  }
`;

const ChapterRail = styled.div`
  position: absolute;
  right: clamp(18px, 2.2vw, 34px);
  top: 41%;
  transform: translateY(-50%);
  z-index: 6;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 36px;
  padding-right: 26px;

  &::before {
    content: "";
    position: absolute;
    right: 8px;
    top: 8px;
    bottom: 8px;
    width: 1px;
    background: rgba(206, 158, 86, 0.22);
  }

  ${tablet} {
    right: 16px;
    gap: 28px;
  }

  ${mobile} {
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    transform: none;
    flex-direction: row;
    justify-content: space-between;
    align-items: center;
    padding: 6px 12px 10px;
    gap: 4px;
    border: 0;
    background: linear-gradient(
      180deg,
      rgba(25, 14, 9, 0.82) 0%,
      rgba(25, 14, 9, 0.36) 72%,
      rgba(25, 14, 9, 0) 100%
    );

    &::before {
      display: none;
    }
  }
`;

const ChapterProgress = styled.span`
  position: absolute;
  right: 8px;
  top: 8px;
  bottom: 8px;
  width: 1px;
  background: linear-gradient(
    180deg,
    rgba(206, 158, 86, 0.82) 0%,
    rgba(184, 80, 61, 0.95) 100%
  );
  transform-origin: top center;
  transform: scaleY(var(--p, 0.34));
  pointer-events: none;

  ${mobile} {
    right: 0;
    left: 0;
    top: 0;
    bottom: auto;
    width: auto;
    height: 1.5px;
    background: linear-gradient(
      90deg,
      rgba(206, 158, 86, 0.88) 0%,
      rgba(184, 80, 61, 0.96) 100%
    );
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
    flex: 1;
    min-height: 44px;
    padding: 4px 2px;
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
})<{ $active?: boolean }>`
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
  font-size: 0.79rem;
  font-weight: ${(p) => (p.$active ? 600 : 400)};
  white-space: nowrap;

  ${mobile} {
    font-size: 0.69rem;
  }
`;

const LowerOverlay = styled.div`
  position: relative;
  z-index: 5;
  width: 100%;
  padding: 0 clamp(24px, 4.9vw, 66px) 24px;
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto minmax(96px, auto);
  align-items: end;
  gap: 24px;

  & > * {
    min-width: 0;
  }

  ${tablet} {
    grid-template-columns: minmax(0, 1fr);
    gap: 16px;
    padding: 0 24px 22px;
  }

  ${mobile} {
    display: flex;
    flex-direction: column;
    align-items: stretch;
    gap: 10px;
    padding: 0 16px 26px;
    background: transparent;

    @media (max-height: 700px) {
      gap: 8px;
      padding: 0 14px 20px;
    }
  }
`;

const HeroCopyCol = styled("div", {
  shouldForwardProp: (prop) => prop !== "$mobileHidden",
})<{ $mobileHidden: boolean }>`
  display: flex;
  flex-direction: column;
  gap: 10px;
  max-width: 492px;

  ${mobile} {
    display: ${(p) => (p.$mobileHidden ? "none" : "flex")};
    gap: 5px;
    max-width: 100%;
  }
`;

const Headline = styled.h1`
  font-family: ${salon.serif};
  font-weight: 400;
  font-size: clamp(2.35rem, 3.8vw, 3.35rem);
  line-height: 1.04;
  letter-spacing: -0.015em;
  color: #f2e5d3;
  text-shadow: 0 2px 26px rgba(15, 8, 4, 0.62);

  ${mobile} {
    width: 100%;
    font-size: clamp(1.62rem, 6.6vw, 2.04rem);
    line-height: 1.05;
    text-shadow: 0 2px 22px rgba(12, 6, 3, 0.8);
  }
`;

const LeadCopy = styled.p`
  font-family: ${salon.sans};
  font-size: 0.94rem;
  line-height: 1.5;
  color: #dfd0be;
  max-width: 468px;
  text-wrap: pretty;
  text-shadow: 0 1px 16px rgba(15, 8, 4, 0.58);

  ${mobile} {
    display: none;
  }
`;

const MobileScrollCue = styled("span", {
  shouldForwardProp: (prop) => prop !== "$hidden",
})<{ $hidden: boolean }>`
  display: none;

  ${mobile} {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    font-family: ${salon.sans};
    font-size: 0.74rem;
    color: ${salon.inkSoft};
    white-space: nowrap;
    flex-shrink: 0;
    opacity: ${(p) => (p.$hidden ? 0 : 0.9)};
    transform: translateY(${(p) => (p.$hidden ? "4px" : "0")});
    transition: opacity 0.28s ease, transform 0.28s ease;
    pointer-events: none;
  }
`;

const CommissionDock = styled("div", {
  shouldForwardProp: (prop) => prop !== "$mobileOpen",
})<{ $mobileOpen: boolean }>`
  justify-self: end;
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: min(416px, 100%);
  width: max-content;
  max-width: min(552px, 100%);
  padding: 11px 12px;
  background: rgba(34, 21, 15, 0.9);
  backdrop-filter: blur(16px);
  border: 1px solid rgba(206, 158, 86, 0.3);
  border-radius: 11px;
  box-shadow: ${salon.shadow};

  ${tablet} {
    justify-self: start;
    width: min(520px, 100%);
  }

  ${mobile} {
    display: ${(p) => (p.$mobileOpen ? "flex" : "none")};
    min-width: 0;
    width: 100%;
    padding: 10px;
    gap: 7px;
    background: rgba(30, 18, 12, 0.94);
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
    p.$active ? "rgba(206, 158, 86, 0.08)" : "transparent"};
  border: 0;
  box-shadow: ${(p) =>
    p.$active ? "inset 0 -1.5px 0 rgba(206, 158, 86, 0.68)" : "none"};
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
    min-height: 40px;
    padding: 7px 8px;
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
})<{ $active?: boolean }>`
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
    gap: 6px;
  }
`;

const SegmentedGroup = styled.div`
  flex: 1 1 auto;
  display: flex;
  align-items: center;
  background: rgba(24, 14, 10, 0.56);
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
  padding: 5px 8px;
  background: ${(p) =>
    !p.$active
      ? "transparent"
      : p.$tone === "metal"
        ? "rgba(206, 158, 86, 0.14)"
        : "rgba(230, 217, 195, 0.09)"};
  color: ${(p) => (p.$active ? "#f2e5d3" : salon.inkSoft)};
  font-family: ${salon.sans};
  font-size: 0.72rem;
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

  ${mobile} {
    min-height: 36px;
    font-size: 0.74rem;
  }
`;

const DesktopCtaSlot = styled.div`
  display: flex;
  width: 100%;

  ${mobile} {
    display: none;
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

  @media (prefers-reduced-motion: reduce) {
    transition: background 0.18s ease;

    &:hover,
    &:active {
      transform: none;
    }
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
  border-radius: 7px;
  border: 1px solid ${(p) => (p.$open ? salon.accent : salon.lineStrong)};
  background: ${(p) =>
    p.$open ? "rgba(42, 26, 18, 0.95)" : "rgba(30, 18, 12, 0.86)"};
  backdrop-filter: blur(16px);
  color: #f2e5d3;
  font-family: ${salon.sans};
  font-size: 0.78rem;
  font-weight: 500;
  white-space: nowrap;
  flex-shrink: 0;
  cursor: pointer;
  transition: border-color 0.18s ease, background 0.18s ease;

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
      ? `linear-gradient(135deg, #efd7a4 0%, ${salon.brass} 100%)`
      : `linear-gradient(135deg, #e7e6e1 0%, ${salon.steel} 100%)`};
  box-shadow: inset 0 0 0 1px rgba(24, 14, 8, 0.3);
`;

const ChevronWrap = styled("span", {
  shouldForwardProp: (prop) => prop !== "$open",
})<{ $open: boolean }>`
  display: inline-flex;
  align-items: center;
  color: ${salon.inkSoft};
  transform: rotate(${(p) => (p.$open ? "180deg" : "0deg")});
  transition: transform 0.2s cubic-bezier(0.16, 1, 0.3, 1);

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`;

const MobileUploadCta = styled(UploadCta)`
  flex: 1 1 auto;
  width: auto;
  min-width: 0;
  height: 44px;
  padding: 0 14px;
  font-size: 0.84rem;
`;

const ScrollHint = styled("a", {
  shouldForwardProp: (prop) => prop !== "$dim",
})<{ $dim: boolean }>`
  justify-self: end;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding-bottom: 10px;
  font-family: ${salon.sans};
  font-size: 0.76rem;
  color: ${salon.inkMuted};
  opacity: ${(p) => (p.$dim ? 0.38 : 0.9)};
  white-space: nowrap;
  transition: opacity 0.25s ease, color 0.15s ease;

  &:hover {
    color: ${salon.kiri};
  }

  &:focus-visible {
    outline: 2px solid ${salon.accent};
    outline-offset: 4px;
    border-radius: 4px;
  }

  ${tablet} {
    display: none;
  }
`;

const CollectionBar = styled.a`
  position: relative;
  z-index: 6;
  height: 44px;
  flex-shrink: 0;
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
 * Generates a warm-lit satin-brushed stainless-steel reverse tag once at load
 * time from the flat brushed brass blank cutout so the 360-degree turn always
 * reveals a reverse face matching the chosen metal finish seamlessly.
 */
function createSteelReverseCanvas(
  blank: HTMLImageElement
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
    const imgData = octx.getImageData(0, 0, w, h);
    const data = imgData.data;
    for (let i = 0; i < data.length; i += 4) {
      if (data[i + 3] === 0) continue;
      // Recover calibrated neutral luminance from warm brass (r≈1.11*L, g≈0.945*L, b≈0.63*L)
      const neutralL = (data[i] / 1.11 + data[i + 1] / 0.945) * 0.5;
      const contrasted = Math.max(
        0,
        Math.min(255, 132 + (neutralL - 140) * 1.15)
      );
      data[i] = Math.min(255, Math.round(contrasted * 1.004));
      data[i + 1] = Math.min(255, Math.round(contrasted * 0.996));
      data[i + 2] = Math.min(255, Math.round(contrasted * 0.98));
    }
    octx.putImageData(imgData, 0, 0);
    return off;
  } catch {
    return blank;
  }
}

/**
 * Resolves the loaded display serif font family (Caladea) for offscreen canvas
 * engraving so the reverse medallion typography matches the storefront wordmark.
 */
function resolveEngravingSerifFamily(): string {
  if (typeof window === "undefined") return "Georgia, serif";
  const resolved = getComputedStyle(document.body).getPropertyValue(
    "--font-display"
  );
  const trimmed = resolved.trim();
  return trimmed ? `${trimmed}, Georgia, serif` : "Caladea, Georgia, serif";
}

/**
 * Traces a classic warm heirloom heart centered at (0, 0) with half-size `s`.
 */
function traceEngravedHeart(c: CanvasRenderingContext2D, s: number) {
  c.beginPath();
  c.moveTo(0, s * 0.88);
  c.bezierCurveTo(
    -s * 0.16,
    s * 0.62,
    -s * 1.06,
    s * 0.14,
    -s * 1.02,
    -s * 0.34
  );
  c.bezierCurveTo(
    -s * 0.99,
    -s * 0.86,
    -s * 0.36,
    -s * 0.96,
    0,
    -s * 0.44
  );
  c.bezierCurveTo(
    s * 0.36,
    -s * 0.96,
    s * 0.99,
    -s * 0.86,
    s * 1.02,
    -s * 0.34
  );
  c.bezierCurveTo(
    s * 1.06,
    s * 0.14,
    s * 0.16,
    s * 0.62,
    0,
    s * 0.88
  );
  c.closePath();
}

/**
 * Draws a tiny 4-point hand-engraved star fleck inside the recessed heart,
 * echoing Tailtelier's signature studio reverse engraving.
 */
function drawTinyStarFleck(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  arm: number
) {
  c.beginPath();
  c.moveTo(x, y - arm);
  c.quadraticCurveTo(x, y, x + arm, y);
  c.quadraticCurveTo(x, y, x, y + arm);
  c.quadraticCurveTo(x, y, x - arm, y);
  c.quadraticCurveTo(x, y, x, y - arm);
  c.closePath();
  c.fill();
}

/**
 * Synthesizes a physically recessed laser-etched reverse medallion plate
 * (heart motif + serif pet name + keepsake line) onto the radial lathe-brushed
 * brass or stainless-steel blank while keeping the Stage 01 front blank pure.
 */
function createEngravedReverseCanvas(
  source: HTMLImageElement | HTMLCanvasElement,
  tone: MetalKey
): HTMLCanvasElement | HTMLImageElement {
  try {
    const w =
      source instanceof HTMLImageElement ? source.naturalWidth : source.width;
    const h =
      source instanceof HTMLImageElement ? source.naturalHeight : source.height;
    const off = document.createElement("canvas");
    off.width = w;
    off.height = h;
    const c = off.getContext("2d");
    if (!c) return source;

    c.drawImage(source, 0, 0, w, h);

    const cx = w * 0.5;
    const cy = h * 0.549;
    const r = w * 0.3635;
    const isBrass = tone === "brass";

    const lipHighlight = isBrass
      ? "rgba(255, 246, 222, 0.46)"
      : "rgba(255, 255, 255, 0.5)";
    const cavityDark = isBrass
      ? "rgba(46, 29, 11, 0.88)"
      : "rgba(32, 32, 30, 0.86)";
    const cavitySoft = isBrass
      ? "rgba(62, 40, 17, 0.78)"
      : "rgba(44, 44, 42, 0.76)";
    const cavityTopShadow = isBrass
      ? "rgba(22, 12, 4, 0.45)"
      : "rgba(12, 12, 12, 0.44)";
    const fleckBright = isBrass
      ? "rgba(235, 206, 146, 0.74)"
      : "rgba(224, 224, 220, 0.76)";

    const serifFamily = resolveEngravingSerifFamily();
    const lipDx = r * 0.0065;
    const lipDy = r * 0.0075;

    // 1) Deeply laser-etched heart motif centered above the pet name
    const heartY = cy - r * 0.34;
    const heartS = r * 0.145;

    // Bright lower-right machined bevel catchlight
    c.save();
    c.translate(cx + lipDx, heartY + lipDy);
    c.fillStyle = lipHighlight;
    traceEngravedHeart(c, heartS);
    c.fill();
    c.restore();

    // Recessed satin oxidized heart cavity (multiply lets brushed grain breathe through)
    c.save();
    c.translate(cx, heartY);
    c.globalCompositeOperation = "multiply";
    const heartGrad = c.createLinearGradient(0, -heartS, 0, heartS);
    heartGrad.addColorStop(
      0,
      isBrass ? "rgba(38, 24, 9, 0.9)" : "rgba(28, 28, 26, 0.88)"
    );
    heartGrad.addColorStop(
      1,
      isBrass ? "rgba(68, 46, 20, 0.82)" : "rgba(52, 52, 50, 0.8)"
    );
    c.fillStyle = heartGrad;
    traceEngravedHeart(c, heartS);
    c.fill();
    c.restore();

    // Crisp incised upper rim shadow & delicate atelier sparkle flecks inside heart
    c.save();
    c.translate(cx, heartY);
    traceEngravedHeart(c, heartS);
    c.strokeStyle = cavityTopShadow;
    c.lineWidth = Math.max(1.2, r * 0.007);
    c.stroke();
    c.clip();
    c.fillStyle = fleckBright;
    drawTinyStarFleck(c, -heartS * 0.4, -heartS * 0.16, heartS * 0.19);
    drawTinyStarFleck(c, heartS * 0.34, -heartS * 0.24, heartS * 0.23);
    drawTinyStarFleck(c, heartS * 0.06, heartS * 0.32, heartS * 0.17);
    c.beginPath();
    c.arc(-heartS * 0.12, -heartS * 0.02, heartS * 0.045, 0, Math.PI * 2);
    c.arc(heartS * 0.42, heartS * 0.16, heartS * 0.04, 0, Math.PI * 2);
    c.fill();
    c.restore();

    // 2) Sculptural serif pet name ("Milo") with physical recessed bevel
    const nameY = cy + r * 0.11;
    const nameSize = Math.round(r * 0.335);
    c.save();
    c.font = `400 ${nameSize}px ${serifFamily}`;
    c.textAlign = "center";
    c.textBaseline = "middle";

    // Lower-right bevel catchlight
    c.fillStyle = lipHighlight;
    c.fillText("Milo", cx + lipDx, nameY + lipDy);

    // Multiply oxidized engraving cut
    c.globalCompositeOperation = "multiply";
    c.fillStyle = cavityDark;
    c.fillText("Milo", cx, nameY);
    c.strokeStyle = cavityTopShadow;
    c.lineWidth = Math.max(0.8, r * 0.0032);
    c.strokeText("Milo", cx, nameY);
    c.restore();

    // 3) Subtle etched hairline flourish rule separating name and inscription
    const ruleY = cy + r * 0.29;
    const ruleHalf = r * 0.17;
    c.save();
    c.lineCap = "round";
    c.strokeStyle = lipHighlight;
    c.lineWidth = Math.max(1, r * 0.0045);
    c.beginPath();
    c.moveTo(cx - ruleHalf + lipDx * 0.6, ruleY + lipDy * 0.7);
    c.lineTo(cx + ruleHalf + lipDx * 0.6, ruleY + lipDy * 0.7);
    c.stroke();

    c.globalCompositeOperation = "multiply";
    c.strokeStyle = cavitySoft;
    c.beginPath();
    c.moveTo(cx - ruleHalf, ruleY);
    c.lineTo(cx + ruleHalf, ruleY);
    c.stroke();
    c.restore();

    // 4) Loving keepsake inscription ("Always by my side")
    const noteY = cy + r * 0.46;
    const noteSize = Math.round(r * 0.115);
    c.save();
    c.font = `italic 400 ${noteSize}px ${serifFamily}`;
    c.textAlign = "center";
    c.textBaseline = "middle";

    c.fillStyle = lipHighlight;
    c.fillText("Always by my side", cx + lipDx * 0.75, noteY + lipDy * 0.75);

    c.globalCompositeOperation = "multiply";
    c.fillStyle = cavitySoft;
    c.fillText("Always by my side", cx, noteY);
    c.restore();

    return off;
  } catch {
    return source;
  }
}

/**
 * Extracts the authentic cream-bordered pet photograph print from the Urushi
 * studio tray plate along its measured paper contour and casts a soft warm
 * espresso shadow, keeping zero diagonal tray-rail artifacts on mobile portrait.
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

  // Warm espresso velvet contact shadow directly under the photographic print
  octx.save();
  octx.shadowColor = "rgba(14, 7, 3, 0.86)";
  octx.shadowBlur = 26;
  octx.shadowOffsetX = 4;
  octx.shadowOffsetY = 12;
  octx.fillStyle = "rgba(24, 13, 8, 1)";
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
 * Samples pure interior warm espresso-chestnut velvet suede texture (zero tray
 * edges) so full-screen portrait mobile gets seamless warm velvet corner-to-corner.
 */
function createPortraitVelvetCanvas(base: HTMLImageElement): HTMLCanvasElement {
  const off = document.createElement("canvas");
  off.width = 300;
  off.height = 340;
  const octx = off.getContext("2d");
  if (!octx) return off;
  octx.drawImage(base, 350, 150, 300, 340, 0, 0, 300, 340);
  return off;
}

/**
 * Draws a restrained, warm candlelit gallery lamp pool on the roasted-chestnut
 * velvet surface beneath the solid-metal medallions.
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
  const r = Math.round(lerp(222, 236, warmth));
  const g = Math.round(lerp(190, 184, warmth));
  const b = Math.round(lerp(148, 118, warmth));
  const grad = ctx.createRadialGradient(cx, cy, radius * 0.12, cx, cy, radius);
  grad.addColorStop(0, `rgba(${r}, ${g}, ${b}, ${intensity})`);
  grad.addColorStop(0.52, `rgba(${r}, ${g}, ${b}, ${intensity * 0.36})`);
  grad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/**
 * Draws the calibrated burnished gold-leaf proofing geometry around the medallion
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
  ctx.lineWidth = Math.max(1, radius * 0.0062);
  ctx.lineCap = "round";

  // Concentric orbiting gold-leaf caliper arcs
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(orbitRad);

  ctx.strokeStyle = "rgba(222, 180, 110, 0.8)";
  const startA = -Math.PI * 0.62;
  const endA = startA + Math.PI * 1.18 * drawRatio;
  ctx.beginPath();
  ctx.arc(0, 0, radius * 1.12, startA, endA);
  ctx.stroke();

  ctx.strokeStyle = "rgba(222, 180, 110, 0.46)";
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
  ctx.strokeStyle = "rgba(222, 180, 110, 0.64)";
  ctx.beginPath();
  ctx.moveTo(radius * 0.18, -axisLen);
  ctx.lineTo(-radius * 0.06, axisLen * 0.92);
  ctx.stroke();
  ctx.restore();

  // Angled caliper ray connecting portrait center toward the source photograph
  ctx.strokeStyle = "rgba(222, 180, 110, 0.64)";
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
    ctx.strokeStyle = "rgba(222, 180, 110, 0.74)";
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
 * turn, 14-slice extruded machined rim thickness, elevation-responsive warm
 * espresso velvet shadow, and candlelit specular catchlight. At yaw = 0,
 * roll = 0, elevation = 0, it stays pixel-registered to the static studio
 * fallback plate for zero-flicker load.
 */
function drawMedallion3D(
  ctx: CanvasRenderingContext2D,
  opts: Medallion3DOptions
) {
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

  // 1) Soft warm espresso velvet contact shadow that expands subtly on lift
  //    and compresses horizontally as the medallion turns edge-on.
  ctx.save();
  const shX = discR * (0.08 + elevation * 0.11);
  const shY = discR * (0.15 + elevation * 0.2);
  const shRadius = discR * (1.23 + elevation * 0.18);
  const shScaleX = Math.max(0.36, 0.36 + 0.64 * absCos);
  ctx.translate(shX, shY);
  ctx.scale(shScaleX, 1);
  const shGrad = ctx.createRadialGradient(
    0,
    0,
    shRadius * 0.42,
    0,
    0,
    shRadius
  );
  const coreAlpha = (0.72 - elevation * 0.16) * shadowOpacity;
  const midAlpha = (0.34 - elevation * 0.04) * shadowOpacity;
  shGrad.addColorStop(0, `rgba(14, 7, 3, ${coreAlpha})`);
  shGrad.addColorStop(0.68, `rgba(14, 7, 3, ${midAlpha})`);
  shGrad.addColorStop(1, "rgba(14, 7, 3, 0)");
  ctx.fillStyle = shGrad;
  ctx.beginPath();
  ctx.arc(0, 0, shRadius, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.rotate(rollRad);

  // Physical thickness of the solid flat brushed metal collar tag edge (~2mm)
  const thickness = discR * 0.115;
  const xNear = (showingBack ? -0.5 : 0.5) * thickness * sinY;
  const xFar = -xNear;

  // 2) Extruded machined solid-metal rim visible during any 3D yaw turn
  if (absSin > 0.022) {
    const rimGrad = ctx.createLinearGradient(0, -discR, 0, discR);
    if (rimTone === "brass") {
      rimGrad.addColorStop(0, "#553b19");
      rimGrad.addColorStop(0.24, "#b88f4d");
      rimGrad.addColorStop(0.45, "#f7e3b3");
      rimGrad.addColorStop(0.64, "#c69c58");
      rimGrad.addColorStop(0.84, "#745428");
      rimGrad.addColorStop(1, "#32220d");
    } else if (rimTone === "steel") {
      rimGrad.addColorStop(0, "#3f3e3b");
      rimGrad.addColorStop(0.24, "#979691");
      rimGrad.addColorStop(0.45, "#f2eee6");
      rimGrad.addColorStop(0.64, "#9d9c97");
      rimGrad.addColorStop(0.84, "#595854");
      rimGrad.addColorStop(1, "#262523");
    } else {
      rimGrad.addColorStop(0, "#533b1c");
      rimGrad.addColorStop(0.24, "#bc9659");
      rimGrad.addColorStop(0.45, "#f8e6bb");
      rimGrad.addColorStop(0.66, "#be9a5e");
      rimGrad.addColorStop(0.86, "#6f532a");
      rimGrad.addColorStop(1, "#30210f");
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

    // Warm candlelit gallery bevel catchlight along the leading milled edge
    ctx.save();
    ctx.strokeStyle =
      rimTone === "steel"
        ? `rgba(248, 244, 236, ${0.34 * absSin})`
        : `rgba(255, 241, 206, ${0.44 * absSin})`;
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
      const limbGrad = ctx.createLinearGradient(-discR, 0, discR, 0);
      const darkEdge = `rgba(14, 8, 4, ${0.22 * absSin})`;
      const warmEdge = `rgba(255, 240, 210, ${0.15 * absSin})`;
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
      specGrad.addColorStop(0, "rgba(255, 243, 218, 0)");
      specGrad.addColorStop(0.5, `rgba(255, 242, 212, ${totalSheen})`);
      specGrad.addColorStop(1, "rgba(255, 243, 218, 0)");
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
  const [selectedMetal, setSelectedMetal] = useState<MetalKey>("brass");
  const [activeStage, setActiveStage] = useState<StageKey>("proof");
  const [canvasReady, setCanvasReady] = useState(false);
  const [mobileDockOpen, setMobileDockOpen] = useState(false);

  const runwayRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const progressBarRef = useRef<HTMLSpanElement>(null);

  // Refs shared with the demand-driven 60fps canvas loop (zero React re-renders per frame).
  const targetPRef = useRef<number>(0.34); // Opens directly on Stage 02 Studio Proof
  const currentPRef = useRef<number>(0.34);
  const manualOverrideRef = useRef<number | null>(null);
  const manualScrollYRef = useRef<number>(0);
  const dockOpenScrollYRef = useRef<number>(0);

  const metalRef = useRef<MetalKey>("brass");
  const targetMetalBlendRef = useRef<number>(1); // 0 = steel, 1 = brass
  const currentMetalBlendRef = useRef<number>(1);
  const userToggledMetalRef = useRef<boolean>(false);
  const metalSheenRef = useRef<number>(0);

  const wakeLoopRef = useRef<() => void>(() => {});
  const imgsRef = useRef<{
    base: HTMLImageElement | null;
    blank: HTMLImageElement | null;
    backBrass: HTMLCanvasElement | HTMLImageElement | null;
    backSteel: HTMLCanvasElement | HTMLImageElement | null;
    brass: HTMLImageElement | null;
    steel: HTMLImageElement | null;
    portraitPhoto: HTMLCanvasElement | null;
    portraitVelvet: HTMLCanvasElement | null;
  }>({
    base: null,
    blank: null,
    backBrass: null,
    backSteel: null,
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
      // 0.00 -> 0.50: Stage 02 Proof (0.34) -> Stage 03 Engraving (0.67) — full 360deg solid-metal turn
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
    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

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
        backBrass,
        backSteel,
        brass,
        steel,
        portraitPhoto,
        portraitVelvet,
      } = imgsRef.current;
      if (
        !base ||
        !blank ||
        !backBrass ||
        !backSteel ||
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
      const turnMidDwell =
        turnRaw < 0.5
          ? 0.5 * smoothstep(0, 0.5, turnRaw)
          : 0.5 + 0.5 * smoothstep(0.5, 1, turnRaw);
      const turnT = lerp(smoothstep(0, 1, turnRaw), turnMidDwell, 0.55);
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
        // PORTRAIT FULL-SCREEN MOBILE CHOREOGRAPHY (WARM URUSHI VELVET)
        // ============================================================
        const zoom = reduced ? 1 : 1 + smoothstep(0.34, 1.0, p) * 0.045;
        ctx.save();
        ctx.translate(cw * 0.5, ch * 0.5);
        ctx.scale(zoom, zoom);
        ctx.translate(-cw * 0.5, -ch * 0.5);

        // Rich edge-to-edge warm roasted-chestnut velvet suede background
        ctx.fillStyle = "#190e09";
        ctx.fillRect(0, 0, cw, ch);
        if (portraitVelvet) {
          ctx.save();
          ctx.globalAlpha = 0.94;
          ctx.drawImage(portraitVelvet, 0, 0, cw, ch);
          ctx.restore();
        }

        // Subtle warm roasted-chestnut perimeter vignette framing the vertical tray
        const vig = ctx.createRadialGradient(
          cw * 0.5,
          ch * 0.42,
          Math.min(cw, ch) * 0.16,
          cw * 0.5,
          ch * 0.44,
          Math.max(cw, ch) * 0.72
        );
        vig.addColorStop(0, "rgba(38, 22, 14, 0)");
        vig.addColorStop(0.65, "rgba(20, 11, 7, 0.3)");
        vig.addColorStop(1, "rgba(13, 7, 4, 0.78)");
        ctx.fillStyle = vig;
        ctx.fillRect(0, 0, cw, ch);

        baseCx = cw * 0.5;
        baseCy = ch * 0.43;
        const portraitRadius = Math.min(cw * 0.34, ch * 0.192);
        drawSize = portraitRadius / 0.3635;

        // Warm candlelit overhead gallery spotlight pool on chestnut velvet
        drawWarmAmbientPool(
          ctx,
          baseCx,
          baseCy,
          portraitRadius * 2.25,
          0.12 + warmTurnBloom * 0.1 + twinSplit * 0.045,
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
            lerp(0.96, 0.91, toProof) * lerp(1.0, 0.24, toEngrave) +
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
        // DESKTOP LANDSCAPE PAULOWNIA & URUSHI TRAY CHOREOGRAPHY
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

        // Warm candlelit spotlight glow builds gently during the turn and twin parting
        // (stays 0 at p = 0.34 so landing frame stays pixel-identical to fallback plate)
        const desktopWarmth = warmTurnBloom * 0.15 + twinSplit * 0.095;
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
      const activeReverseImg = isBrassPrimary ? backBrass : backSteel;
      const activeRimTone: RimTone = isBrassPrimary ? "brass" : "steel";

      // Helper drawing a single finished metal face (smoothly cross-fading steel
      // and brass when the visitor toggles finish so switches feel velvety).
      const drawSelectedSolidFront = (
        c: CanvasRenderingContext2D,
        size: number
      ) => {
        if (metalBlend <= 0.01) {
          c.drawImage(steel, -size * 0.5, -size * 0.549, size, size);
        } else if (metalBlend >= 0.99) {
          c.drawImage(brass, -size * 0.5, -size * 0.549, size, size);
        } else {
          c.drawImage(steel, -size * 0.5, -size * 0.549, size, size);
          c.save();
          c.globalAlpha *= metalBlend;
          c.drawImage(brass, -size * 0.5, -size * 0.549, size, size);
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
        const secondaryReverse = isBrassPrimary ? backSteel : backBrass;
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
            0.095 * twinSplit,
            isBrassPrimary ? 0.3 : 0.85
          );
        }

        // Draw secondary FIRST (underneath), primary LAST (on top — zero color snap!)
        drawMedallion3D(ctx, {
          frontDraw: (c, size) => {
            c.drawImage(secondaryImg, -size * 0.5, -size * 0.549, size, size);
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
          sheenPos: isBrassPrimary
            ? -0.4 + twinSplit * 0.9
            : 0.4 - twinSplit * 0.9,
          alpha: secAlpha,
        });

        drawMedallion3D(ctx, {
          frontDraw: (c, size) => {
            c.drawImage(primaryImg, -size * 0.5, -size * 0.549, size, size);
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
        // STAGE 01 -> 02 (PROOF) -> 03 (WEIGHTED 360deg SOLID-METAL TURN)
        // ============================================================
        const introT = smoothstep(0.0, 0.33, p);
        const introRoll = reduced ? 0 : -0.22 * (1 - introT);
        const introYaw = reduced ? 0 : -0.26 * (1 - introT);

        // Full 360deg horological coin turn across Stage 02 -> Stage 03
        const turnYaw = reduced ? 0 : turnT * Math.PI * 2;
        const turnRoll = reduced ? 0 : -0.14 * Math.sin(turnT * Math.PI * 2);
        const elevation = reduced ? 0 : warmTurnBloom;
        const liftScale = reduced ? 1 : 1 + elevation * 0.085;

        const yawRad = introYaw + turnYaw;
        const rollRad = introRoll + turnRoll;

        // Metal finish resolves cleanly while coin turns through its brushed reverse
        // (cos(yaw) < 0 around turnT = 0.5), or directly in reduced-motion mode.
        const showSolidEngraved = reduced ? p >= 0.5 : turnT >= 0.5;

        // Rim tone matches the warm gold-leaf proof edge as it turns away,
        // then transitions cleanly to the selected solid metal on the reverse.
        const rimTone: RimTone =
          !reduced && turnT < 0.25 ? "split" : activeRimTone;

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

            // Stage 01 -> 02: Blank disc -> diagonal gold-leaf etch sweep into Brass/Steel proof
            if (etchReveal < 0.999) {
              c.drawImage(blank, -size * 0.5, -size * 0.549, size, size);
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
              c.drawImage(brass, -size * 0.5, -size * 0.549, size, size);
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
              c.drawImage(steel, -size * 0.5, -size * 0.549, size, size);
              c.restore();

              // Warm gold-leaf caliper scan beam during active 01 -> 02 etch sweep
              if (etchReveal > 0.02 && etchReveal < 0.98) {
                const beamAlpha = Math.sin(etchReveal * Math.PI) * 0.72;
                c.save();
                c.strokeStyle = `rgba(232, 191, 118, ${beamAlpha})`;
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

        // Calibrated burnished gold-leaf proofing guides around Stage 02 Studio Proof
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

    Promise.all([
      loadDecoded("/urushi/urushi-tray-base.jpg"),
      loadDecoded("/urushi/medallion-blank.png"),
      loadDecoded("/urushi/medallion-brass.png"),
      loadDecoded("/urushi/medallion-steel.png"),
    ])
      .then(([base, blank, brass, steel]) => {
        if (cancelled) return;
        const blankSteel = createSteelReverseCanvas(blank);
        const backBrass = createEngravedReverseCanvas(blank, "brass");
        const backSteel = createEngravedReverseCanvas(blankSteel, "steel");
        const portraitPhoto = createPortraitPhotoCanvas(base);
        const portraitVelvet = createPortraitVelvetCanvas(base);
        imgsRef.current = {
          base,
          blank,
          backBrass,
          backSteel,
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

        // Rebake reverse engraving once local Caladea serif finishes loading
        if (typeof document !== "undefined" && document.fonts?.ready) {
          document.fonts.ready.then(() => {
            if (cancelled) return;
            imgsRef.current.backBrass = createEngravedReverseCanvas(
              blank,
              "brass"
            );
            imgsRef.current.backSteel = createEngravedReverseCanvas(
              blankSteel,
              "steel"
            );
            paintCurrentFrame();
          });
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
              srcSet="/urushi/kiri-hero-mobile-fallback.jpg"
            />
            <FallbackPlate
              src="/urushi/kiri-hero-fallback.jpg"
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
        </ChapterRail>

        <LowerOverlay>
          <HeroCopyCol $mobileHidden={mobileDockOpen}>
            <Headline>
              {t("titleLine1")}
              <br />
              {t("titleLine2")}
            </Headline>
            <LeadCopy>{t("lead")}</LeadCopy>
            <MobileScrollCue
              $hidden={activeStage === "engraving" || activeStage === "heirloom"}
              aria-hidden="true"
            >
              <span>{t("scrollHint")}</span>
              <ArrowDownIcon size={12} />
            </MobileScrollCue>
          </HeroCopyCol>

          <CommissionDock
            id="hero-commission-options"
            $mobileOpen={mobileDockOpen}
          >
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
                  onClick={() => handleMetalChange("steel")}
                >
                  {t("dock.steel")}
                </SegBtn>
                <SegSlash aria-hidden="true">/</SegSlash>
                <SegBtn
                  type="button"
                  $active={selectedMetal === "brass"}
                  $tone="metal"
                  aria-pressed={selectedMetal === "brass"}
                  onClick={() => handleMetalChange("brass")}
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

            <DesktopCtaSlot>
              <UploadCta
                href={commissionHref}
                onClick={() => setDesignMode(designMode)}
              >
                <CameraIcon size={15} />
                <span>{t("ctaPrimary")}</span>
              </UploadCta>
            </DesktopCtaSlot>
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
              <TabPrice $active>{`$${activeKeepsake.price}`}</TabPrice>
              <ChevronWrap $open={mobileDockOpen} aria-hidden="true">
                <ChevronDownIcon size={13} />
              </ChevronWrap>
            </MobileOptionsBtn>

            <MobileUploadCta
              href={commissionHref}
              onClick={() => setDesignMode(designMode)}
            >
              <CameraIcon size={15} />
              <span>{t("ctaPrimary")}</span>
            </MobileUploadCta>
          </MobileActionBar>

          <ScrollHint href="#shop" $dim={activeStage === "heirloom"}>
            <span>{t("scrollHint")}</span>
            <ArrowDownIcon size={13} />
          </ScrollHint>
        </LowerOverlay>

        <CollectionBar href="#shop">
          <span>{t("collectionIndex")}</span>
        </CollectionBar>
      </StickyStage>
    </HeroRunway>
  );
}
