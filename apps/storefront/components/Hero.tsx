"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import NextImage from "next/image";
import styled from "@emotion/styled";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { useCart } from "@/components/hooks/useCart";
import { useMetalPreference } from "@/components/context/MetalPreferenceContext";
import { MetalToggle } from "@/components/ui/MetalToggle";
import { ArrowDownIcon, ArrowRightIcon } from "@/components/ui/Icons";
import { salon } from "./salonTokens";
import {
  COLLAR_BLANK_ASSETS,
  CRAFT_STEPS,
  PHASE_BOUNDS,
  SHOWCASE_KEEPSAKES,
  type CraftStepKey,
  type KeepsakeSlug,
} from "./showcase/showcaseData";
import {
  clamp01,
  computeMacroCenter,
  computeMacroSize,
  easeInOutCubic,
  easeOutCubic,
  lerp,
  renderCraftIntroFrame,
  smoothstep,
  type CraftLoadedImages,
} from "./showcase/craftRenderer";

const tablet = "@media (max-width: 1120px)";
const mobile = "@media (max-width: 720px)";

/* ============================================================================
 * LAYOUT & STAGE CONTAINERS
 * ========================================================================== */

const HeroRunway = styled.section`
  position: relative;
  height: calc(clamp(620px, calc(100svh - 56px), 920px) + 3300px);
  background: ${salon.bg};

  ${mobile} {
    height: calc(calc(100svh - 56px) + 2400px);
  }

  @media (prefers-reduced-motion: reduce) {
    height: auto;
  }
`;

const StickyStage = styled.div`
  position: sticky;
  top: 56px;
  height: clamp(620px, calc(100svh - 56px), 920px);
  width: 100%;
  overflow: hidden;
  background: radial-gradient(
    ellipse 78% 72% at 50% 45%,
    ${salon.bgElevated} 0%,
    ${salon.bg} 66%,
    #f1e9dc 100%
  );
  border-bottom: 1px solid ${salon.line};
  isolation: isolate;

  ${mobile} {
    height: calc(100svh - 56px);
    min-height: 580px;
    max-height: none;
  }

  @media (prefers-reduced-motion: reduce) {
    position: relative;
    top: 0;
    height: clamp(640px, calc(100svh - 56px), 860px);
    min-height: 620px;

    ${mobile} {
      height: auto;
      min-height: 760px;
      padding-bottom: 72px;
    }
  }
`;

/** Subtle architectural perimeter hairlines framing the sunlit atelier stage */
const AtelierFrameLines = styled.div`
  position: absolute;
  inset: 18px 28px 54px 28px;
  border: 1px solid rgba(212, 198, 178, 0.36);
  border-radius: 2px;
  pointer-events: none;
  z-index: 1;

  ${mobile} {
    inset: 10px 14px 52px 14px;
  }
`;

/** Warm linen tonal pool & architectural tabletop baseline grounding the 4-piece finale */
const FinaleGroundLayer = styled.div`
  position: absolute;
  inset: 0;
  z-index: 2;
  opacity: 0;
  pointer-events: none;
  will-change: opacity;
`;

const FinaleTonalPool = styled.div`
  position: absolute;
  left: 4%;
  right: 17%;
  top: 14%;
  bottom: 10%;
  border-radius: 50%;
  background: radial-gradient(
    ellipse 66% 58% at 48% 55%,
    rgba(222, 211, 194, 0.56) 0%,
    rgba(235, 226, 211, 0.28) 54%,
    rgba(247, 243, 236, 0) 82%
  );

  ${mobile} {
    left: 2%;
    right: 2%;
    top: 16%;
    bottom: 22%;
  }
`;

const FinaleGroundDatum = styled("div", {
  shouldForwardProp: (prop) => prop !== "$quiet",
})<{ $quiet: boolean }>`
  position: absolute;
  left: 7%;
  right: 22%;
  bottom: 13.5%;
  height: 1px;
  background: linear-gradient(
    90deg,
    rgba(176, 141, 87, 0) 0%,
    rgba(176, 141, 87, 0.28) 14%,
    rgba(176, 141, 87, 0.28) 86%,
    rgba(176, 141, 87, 0) 100%
  );
  opacity: ${(p) => (p.$quiet ? 0.35 : 1)};
  transition: opacity 0.4s ease;

  ${mobile} {
    display: none;
  }
`;

/* ============================================================================
 * TOP BAR (STAGE HEADING + CONSISTENT METAL TOGGLE)
 * ========================================================================== */

const StageHeader = styled.div`
  position: absolute;
  top: 32px;
  left: 48px;
  right: 48px;
  z-index: 8;
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 24px;
  pointer-events: none;

  ${tablet} {
    top: 26px;
    left: 28px;
    right: 28px;
  }

  ${mobile} {
    top: 18px;
    left: 20px;
    right: 20px;
    flex-direction: column;
    align-items: flex-start;
    gap: 10px;
  }
`;

const HeadingBlock = styled.div`
  max-width: 380px;
  pointer-events: auto;

  ${mobile} {
    max-width: 100%;
  }
`;

const StageHeading = styled.h1`
  font-family: ${salon.serif};
  font-weight: 400;
  font-size: clamp(2rem, 2.95vw, 2.75rem);
  line-height: 1.04;
  letter-spacing: -0.02em;
  color: ${salon.ink};
  margin: 0;

  em {
    font-style: italic;
    color: ${salon.accent};
    font-weight: 400;
  }

  ${mobile} {
    font-size: clamp(1.52rem, 6.2vw, 1.95rem);
  }
`;

const PhaseCaption = styled.p`
  margin-top: 10px;
  font-family: ${salon.sans};
  font-size: 0.85rem;
  line-height: 1.5;
  color: ${salon.inkSoft};
  max-width: 34ch;

  ${mobile} {
    display: none;
  }
`;

const TopControlSlot = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
  pointer-events: auto;
  padding-top: 2px;
`;

/* ============================================================================
 * CRAFT INTRO CANVAS + INSTANT SSR FALLBACK PLATE
 * ========================================================================== */

const CraftCanvas = styled("canvas", {
  shouldForwardProp: (prop) => prop !== "$ready",
})<{ $ready: boolean }>`
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  display: block;
  z-index: 3;
  opacity: ${(p) => (p.$ready ? 1 : 0)};
  pointer-events: none;
`;

const InitialFallbackWrap = styled("div", {
  shouldForwardProp: (prop) => prop !== "$hidden",
})<{ $hidden: boolean }>`
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 3;
  opacity: ${(p) => (p.$hidden ? 0 : 1)};
  pointer-events: none;
  transition: opacity 0.25s ease;

  img {
    width: min(42vw, 62vh, 490px);
    height: auto;
    filter: drop-shadow(0 18px 26px rgba(43, 38, 32, 0.16));
  }

  ${mobile} {
    img {
      width: min(72vw, 48vh, 340px);
    }
  }
`;

/* ============================================================================
 * 4 INTERACTIVE KEEPSAKES (TIGHT HITBOXES + SOFT CONTACT SHADOWS + CLEAN FLIP)
 * ========================================================================== */

const KeepsakeStageLayer = styled.div`
  position: absolute;
  inset: 0;
  z-index: 4;
  pointer-events: none;
`;

const PieceTrajectorySlot = styled.div`
  position: absolute;
  top: 0;
  left: 0;
  will-change: transform, opacity;
  pointer-events: none;
`;

/**
 * Non-interactive transform shell so transparent PNG margins never intercept clicks
 * intended for neighboring pieces behind or beside a zoomed keepsake.
 */
const PieceVisualWrap = styled("div", {
  shouldForwardProp: (prop) =>
    prop !== "$focused" &&
    prop !== "$dimmed" &&
    prop !== "$hovered" &&
    prop !== "$zoomScale" &&
    prop !== "$nudgeX" &&
    prop !== "$nudgeY" &&
    prop !== "$dimNudgeX",
})<{
  $focused: boolean;
  $dimmed: boolean;
  $hovered: boolean;
  $zoomScale: number;
  $nudgeX: number;
  $nudgeY: number;
  $dimNudgeX: number;
}>`
  position: relative;
  width: 100%;
  height: 100%;
  pointer-events: none;
  transform-origin: center center;
  transform: ${(p) => {
    if (p.$focused) {
      return `translate3d(${p.$nudgeX}px, ${p.$nudgeY}px, 0) scale(${p.$zoomScale})`;
    }
    if (p.$dimmed) {
      return p.$hovered
        ? `translate3d(${p.$dimNudgeX}px, -3px, 0) scale(0.93)`
        : `translate3d(${p.$dimNudgeX}px, 0, 0) scale(0.87)`;
    }
    return p.$hovered
      ? "translate3d(0, -4px, 0) scale(1.035)"
      : "translate3d(0, 0, 0) scale(1)";
  }};
  opacity: ${(p) => (p.$dimmed ? (p.$hovered ? 0.82 : 0.27) : 1)};
  transition: transform 0.6s cubic-bezier(0.22, 1, 0.36, 1),
    opacity 0.42s cubic-bezier(0.22, 1, 0.36, 1);

  @media (prefers-reduced-motion: reduce) {
    transition: opacity 0.2s ease;
    transform: ${(p) =>
      p.$focused
        ? `translate3d(${p.$nudgeX}px, ${p.$nudgeY}px, 0) scale(${p.$zoomScale})`
        : "translate3d(0, 0, 0) scale(1)"};
  }
`;

/** Media wrapper applies subtle blur strictly to dimmed non-hovered neighbors */
const PieceMediaWrap = styled("div", {
  shouldForwardProp: (prop) => prop !== "$blurred",
})<{ $blurred: boolean }>`
  position: relative;
  width: 100%;
  height: 100%;
  pointer-events: none;
  filter: ${(p) => (p.$blurred ? "blur(1.5px) saturate(0.76)" : "none")};
  transition: filter 0.42s cubic-bezier(0.22, 1, 0.36, 1);
`;

/** Soft directional contact shadow anchoring each piece onto the warm linen stage */
const PieceContactShadow = styled("span", {
  shouldForwardProp: (prop) =>
    prop !== "$left" &&
    prop !== "$top" &&
    prop !== "$width" &&
    prop !== "$focused" &&
    prop !== "$dimmed",
})<{
  $left: number;
  $top: number;
  $width: number;
  $focused: boolean;
  $dimmed: boolean;
}>`
  position: absolute;
  left: ${(p) => `${p.$left}%`};
  top: ${(p) => `${p.$top}%`};
  width: ${(p) => `${p.$width}%`};
  height: 10%;
  border-radius: 50%;
  background: radial-gradient(
    ellipse at center,
    rgba(43, 38, 32, 0.19) 0%,
    rgba(43, 38, 32, 0.07) 52%,
    rgba(43, 38, 32, 0) 76%
  );
  filter: blur(7px);
  pointer-events: none;
  opacity: ${(p) => (p.$dimmed ? 0.3 : p.$focused ? 0.65 : 0.92)};
  transform: ${(p) =>
    p.$focused
      ? "translate3d(0, 12px, 0) scale(1.06)"
      : "translate3d(0, 0, 0) scale(1)"};
  transition: opacity 0.45s ease, transform 0.58s cubic-bezier(0.22, 1, 0.36, 1);
`;

/**
 * Overlapping crossfade + subtle 3D coin turn for Collar Tag Front / Reverse.
 * Outgoing face holds 80ms before dissolving while incoming turns in immediately,
 * keeping combined metallic disc opacity > 90% at mid-flip so it never disappears.
 */
const FaceLayer = styled("span", {
  shouldForwardProp: (prop) => prop !== "$active" && prop !== "$side",
})<{ $active: boolean; $side: "front" | "reverse" }>`
  position: absolute;
  inset: 0;
  display: block;
  pointer-events: none;
  opacity: ${(p) => (p.$active ? 1 : 0)};
  transform: ${(p) =>
    p.$active
      ? "perspective(1100px) rotateY(0deg) scale(1)"
      : p.$side === "front"
        ? "perspective(1100px) rotateY(-22deg) scale(0.95)"
        : "perspective(1100px) rotateY(22deg) scale(0.95)"};
  transition: ${(p) =>
    p.$active
      ? "opacity 0.34s cubic-bezier(0.22, 1, 0.36, 1), transform 0.52s cubic-bezier(0.22, 1, 0.36, 1)"
      : "opacity 0.32s ease-in 0.08s, transform 0.5s cubic-bezier(0.22, 1, 0.36, 1)"};

  @media (prefers-reduced-motion: reduce) {
    transform: none;
    transition: opacity 0.16s ease;
  }
`;

const MetalCrossfadeImg = styled("img", {
  shouldForwardProp: (prop) => prop !== "$visible" && prop !== "$shadow",
})<{ $visible: boolean; $shadow: "rest" | "focused" | "dimmed" }>`
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: contain;
  display: block;
  opacity: ${(p) => (p.$visible ? 1 : 0)};
  filter: ${(p) =>
    p.$shadow === "focused"
      ? "drop-shadow(0 26px 32px rgba(43, 38, 32, 0.2))"
      : p.$shadow === "dimmed"
        ? "drop-shadow(0 8px 14px rgba(43, 38, 32, 0.08))"
        : "drop-shadow(0 16px 22px rgba(43, 38, 32, 0.15))"};
  transition: opacity 0.34s ease, filter 0.45s ease;
  user-select: none;
  pointer-events: none;

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`;

/** Tight clickable hit target matching strictly the opaque metal silhouette */
const PieceHitButton = styled("button", {
  shouldForwardProp: (prop) =>
    prop !== "$interactive" &&
    prop !== "$left" &&
    prop !== "$top" &&
    prop !== "$width" &&
    prop !== "$height" &&
    prop !== "$radius",
})<{
  $interactive: boolean;
  $left: number;
  $top: number;
  $width: number;
  $height: number;
  $radius: string;
}>`
  position: absolute;
  left: ${(p) => `${p.$left}%`};
  top: ${(p) => `${p.$top}%`};
  width: ${(p) => `${p.$width}%`};
  height: ${(p) => `${p.$height}%`};
  border-radius: ${(p) => p.$radius};
  padding: 0;
  border: 0;
  background: transparent;
  z-index: 3;
  cursor: ${(p) => (p.$interactive ? "pointer" : "default")};
  pointer-events: ${(p) => (p.$interactive ? "auto" : "none")};

  &:focus-visible {
    outline: 2px solid ${salon.accent};
    outline-offset: 6px;
  }
`;

/* ============================================================================
 * WHISPER-QUIET HAIRLINE PIN (REPLACING OVERSIZED HOTSPOT CIRCLES)
 * ========================================================================== */

const HairlinePin = styled("span", {
  shouldForwardProp: (prop) =>
    prop !== "$active" &&
    prop !== "$visible" &&
    prop !== "$dimmed" &&
    prop !== "$side" &&
    prop !== "$left" &&
    prop !== "$top",
})<{
  $active: boolean;
  $visible: boolean;
  $dimmed: boolean;
  $side: "left" | "right";
  $left: number;
  $top: number;
}>`
  position: absolute;
  left: ${(p) => `${p.$left}%`};
  top: ${(p) => `${p.$top}%`};
  display: inline-flex;
  flex-direction: ${(p) => (p.$side === "left" ? "row-reverse" : "row")};
  align-items: center;
  gap: 5px;
  transform: ${(p) =>
    p.$side === "left" ? "translate(-100%, -50%)" : "translate(0, -50%)"};
  opacity: ${(p) =>
    !p.$visible ? 0 : p.$active ? 1 : p.$dimmed ? 0.52 : 0.78};
  pointer-events: none;
  transition: opacity 0.35s ease;

  ${mobile} {
    display: none;
  }
`;

const PinPoint = styled("span", {
  shouldForwardProp: (prop) => prop !== "$active",
})<{ $active: boolean }>`
  width: 4px;
  height: 4px;
  border-radius: 50%;
  flex-shrink: 0;
  background: ${(p) => (p.$active ? salon.accent : salon.gold)};
  box-shadow: ${(p) =>
    p.$active ? `0 0 0 2.5px rgba(176, 141, 87, 0.22)` : "none"};
`;

const PinStem = styled("span", {
  shouldForwardProp: (prop) => prop !== "$active",
})<{ $active: boolean }>`
  width: ${(p) => (p.$active ? "20px" : "14px")};
  height: 1px;
  background: ${(p) =>
    p.$active ? salon.accent : "rgba(176, 141, 87, 0.62)"};
  transition: width 0.28s ease, background 0.28s ease;
`;

const PinNum = styled("span", {
  shouldForwardProp: (prop) => prop !== "$active",
})<{ $active: boolean }>`
  font-family: ${salon.mono};
  font-size: 0.66rem;
  font-weight: 500;
  letter-spacing: 0.1em;
  font-variant-numeric: tabular-nums;
  color: ${(p) => (p.$active ? salon.accent : salon.inkMuted)};
`;

/* ============================================================================
 * MINIMAL JETBRAINS MONO CRAFT STEP RAIL + SINGLE HAIRLINE PROGRESS RULE
 * ========================================================================== */

const CraftRailDock = styled("div", {
  shouldForwardProp: (prop) => prop !== "$visible",
})<{ $visible: boolean }>`
  position: absolute;
  left: 50%;
  bottom: 72px;
  transform: translateX(-50%)
    translateY(${(p) => (p.$visible ? "0" : "8px")});
  z-index: 7;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  width: min(440px, calc(100% - 48px));
  opacity: ${(p) => (p.$visible ? 1 : 0)};
  pointer-events: ${(p) => (p.$visible ? "auto" : "none")};
  transition: opacity 0.36s ease, transform 0.36s cubic-bezier(0.22, 1, 0.36, 1);

  ${mobile} {
    bottom: 62px;
    width: calc(100% - 36px);
    gap: 8px;
  }

  @media (prefers-reduced-motion: reduce) {
    transition: opacity 0.2s ease;
    transform: translateX(-50%);
  }
`;

const CraftStepRow = styled.div`
  width: 100%;
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  align-items: center;
  gap: 8px;
`;

const CraftStepBtn = styled("button", {
  shouldForwardProp: (prop) => prop !== "$active" && prop !== "$align",
})<{ $active: boolean; $align: "left" | "center" | "right" }>`
  border: 0;
  background: none;
  padding: 4px 2px;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: ${(p) =>
    p.$align === "left"
      ? "flex-start"
      : p.$align === "right"
        ? "flex-end"
        : "center"};
  gap: 6px;
  font-family: ${salon.mono};
  font-size: 0.72rem;
  font-weight: 500;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  font-variant-numeric: tabular-nums;
  color: ${(p) => (p.$active ? salon.ink : salon.inkMuted)};
  transition: color 0.2s ease;
  white-space: nowrap;

  &:hover {
    color: ${salon.ink};
  }

  &:focus-visible {
    outline: 2px solid ${salon.accent};
    outline-offset: 4px;
    border-radius: 4px;
  }

  ${mobile} {
    font-size: 0.65rem;
    letter-spacing: 0.08em;
    min-height: 36px;
  }
`;

const StepNumAccent = styled("span", {
  shouldForwardProp: (prop) => prop !== "$active",
})<{ $active: boolean }>`
  color: ${(p) => (p.$active ? salon.accent : "inherit")};
`;

const SingleProgressTrack = styled.div`
  position: relative;
  width: 100%;
  height: 1px;
  background: ${salon.lineStrong};
  overflow: hidden;
`;

const SingleProgressFill = styled.span`
  position: absolute;
  inset: 0;
  background: ${salon.accent};
  transform-origin: left center;
  transform: scaleX(var(--craft-p, 0.12));
  will-change: transform;
`;

const ScrollCueRow = styled("a", {
  shouldForwardProp: (prop) => prop !== "$hidden",
})<{ $hidden: boolean }>`
  position: absolute;
  right: 48px;
  bottom: 72px;
  z-index: 7;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-family: ${salon.sans};
  font-size: 0.76rem;
  color: ${salon.inkSoft};
  opacity: ${(p) => (p.$hidden ? 0 : 0.85)};
  pointer-events: ${(p) => (p.$hidden ? "none" : "auto")};
  transition: opacity 0.3s ease, color 0.18s ease;

  &:hover {
    color: ${salon.ink};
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

/* ============================================================================
 * RIGHT-SIDE SELECTOR RAIL (4 KEEPSAKES SYNCED WITH STAGE + CARD)
 * ========================================================================== */

const SelectorRail = styled("aside", {
  shouldForwardProp: (prop) => prop !== "$visible" && prop !== "$cardOpen",
})<{ $visible: boolean; $cardOpen: boolean }>`
  position: absolute;
  right: 36px;
  top: 50%;
  transform: translateY(-50%)
    translateX(${(p) => (p.$visible ? "0" : "14px")});
  z-index: 8;
  width: 196px;
  display: flex;
  flex-direction: column;
  padding-left: 16px;
  border-left: 1px solid ${salon.lineStrong};
  opacity: ${(p) => (p.$visible ? 1 : 0)};
  pointer-events: ${(p) => (p.$visible ? "auto" : "none")};
  transition: opacity 0.42s ease, transform 0.46s cubic-bezier(0.22, 1, 0.36, 1);

  ${tablet} {
    right: 22px;
    width: 178px;
    padding-left: 14px;
  }

  ${mobile} {
    position: absolute;
    top: auto;
    right: 16px;
    left: 16px;
    bottom: ${(p) => (p.$cardOpen ? "246px" : "66px")};
    width: auto;
    flex-direction: row;
    align-items: center;
    justify-content: space-between;
    padding: 0;
    border-left: 0;
    gap: 6px;
    transform: translateY(${(p) => (p.$visible ? "0" : "8px")});
    transition: opacity 0.42s ease, bottom 0.38s cubic-bezier(0.22, 1, 0.36, 1),
      transform 0.46s cubic-bezier(0.22, 1, 0.36, 1);
  }

  @media (prefers-reduced-motion: reduce) {
    transition: opacity 0.2s ease;
    transform: translateY(-50%);

    ${mobile} {
      transform: none;
    }
  }
`;

const SelectorList = styled.div`
  display: flex;
  flex-direction: column;
  gap: 2px;

  ${mobile} {
    flex-direction: row;
    width: 100%;
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 6px;
  }
`;

const SelectorBtn = styled("button", {
  shouldForwardProp: (prop) => prop !== "$active",
})<{ $active: boolean }>`
  position: relative;
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 10px;
  padding: 11px 4px 11px 0;
  border: 0;
  border-bottom: 1px solid ${salon.line};
  background: transparent;
  text-align: left;
  cursor: pointer;
  color: ${(p) => (p.$active ? salon.ink : salon.inkSoft)};
  transition: color 0.2s ease;

  &:last-of-type {
    border-bottom: 0;
  }

  &::before {
    content: "";
    position: absolute;
    left: -17px;
    top: 10px;
    bottom: 10px;
    width: 2px;
    background: ${(p) => (p.$active ? salon.accent : "transparent")};
    transition: background 0.22s ease;

    ${tablet} {
      left: -15px;
    }
  }

  &:hover {
    color: ${salon.ink};
  }

  &:focus-visible {
    outline: 2px solid ${salon.accent};
    outline-offset: 4px;
    border-radius: 4px;
  }

  ${mobile} {
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 2px;
    padding: 7px 4px;
    border: 1px solid ${(p) => (p.$active ? salon.gold : salon.line)};
    border-radius: ${salon.radiusSm};
    background: ${(p) =>
      p.$active ? "rgba(255, 253, 249, 0.96)" : "rgba(255, 253, 249, 0.72)"};
    min-height: 44px;

    &:last-of-type {
      border-bottom: 1px solid ${(p) => (p.$active ? salon.gold : salon.line)};
    }

    &::before {
      display: none;
    }
  }
`;

const SelectorLeft = styled.span`
  display: inline-flex;
  align-items: baseline;
  gap: 8px;
  min-width: 0;

  ${mobile} {
    flex-direction: column;
    align-items: center;
    gap: 1px;
  }
`;

const SelectorIdx = styled("span", {
  shouldForwardProp: (prop) => prop !== "$active",
})<{ $active: boolean }>`
  font-family: ${salon.mono};
  font-size: 0.7rem;
  font-weight: 500;
  letter-spacing: 0.08em;
  font-variant-numeric: tabular-nums;
  color: ${(p) => (p.$active ? salon.accent : salon.inkMuted)};
`;

const SelectorName = styled("span", {
  shouldForwardProp: (prop) => prop !== "$active",
})<{ $active: boolean }>`
  font-family: ${salon.sans};
  font-size: 0.84rem;
  font-weight: ${(p) => (p.$active ? 600 : 400)};
  white-space: nowrap;

  ${mobile} {
    font-size: 0.68rem;
  }
`;

const SelectorPrice = styled("span", {
  shouldForwardProp: (prop) => prop !== "$active",
})<{ $active: boolean }>`
  font-family: ${salon.mono};
  font-size: 0.72rem;
  font-variant-numeric: tabular-nums;
  color: ${(p) => (p.$active ? salon.ink : salon.inkMuted)};

  ${mobile} {
    display: none;
  }
`;

const RailFooterControls = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-top: 14px;
  padding-top: 12px;
  border-top: 1px solid ${salon.line};

  ${mobile} {
    display: none;
  }
`;

const RailMicroBtn = styled("button", {
  shouldForwardProp: (prop) => prop !== "$active",
})<{ $active?: boolean }>`
  border: 0;
  background: none;
  padding: 2px 0;
  font-family: ${salon.mono};
  font-size: 0.67rem;
  font-weight: ${(p) => (p.$active ? 600 : 400)};
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: ${(p) => (p.$active ? salon.accent : salon.inkMuted)};
  cursor: pointer;
  transition: color 0.18s ease;

  &:hover {
    color: ${salon.ink};
  }

  &:focus-visible {
    outline: 2px solid ${salon.accent};
    outline-offset: 3px;
    border-radius: 3px;
  }
`;

/* ============================================================================
 * FLOATING BOTTOM-LEFT KEEPSAKE CARD
 * ========================================================================== */

const FloatingCard = styled("div", {
  shouldForwardProp: (prop) => prop !== "$visible",
})<{ $visible: boolean }>`
  position: absolute;
  left: 48px;
  bottom: 72px;
  z-index: 8;
  width: 316px;
  max-width: calc(100% - 56px);
  padding: 18px 20px;
  background: rgba(255, 253, 249, 0.95);
  backdrop-filter: blur(14px);
  border: 1px solid ${salon.lineStrong};
  border-radius: ${salon.radius};
  box-shadow: ${salon.shadowSm};
  opacity: ${(p) => (p.$visible ? 1 : 0)};
  visibility: ${(p) => (p.$visible ? "visible" : "hidden")};
  transform: translateY(${(p) => (p.$visible ? "0" : "12px")});
  pointer-events: ${(p) => (p.$visible ? "auto" : "none")};
  transition: opacity 0.36s ease, transform 0.42s cubic-bezier(0.22, 1, 0.36, 1),
    visibility 0s linear ${(p) => (p.$visible ? "0s" : "0.36s")};

  ${tablet} {
    left: 28px;
    width: 296px;
    padding: 16px 18px;
  }

  ${mobile} {
    left: 16px;
    right: 16px;
    bottom: 58px;
    width: auto;
    max-width: none;
    padding: 12px 14px;
  }

  @media (prefers-reduced-motion: reduce) {
    transition: opacity 0.2s ease,
      visibility 0s linear ${(p) => (p.$visible ? "0s" : "0.2s")};
    transform: none;
  }
`;

const CardTopRow = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin-bottom: 8px;
`;

const CardMetaMono = styled.span`
  font-family: ${salon.mono};
  font-size: 0.72rem;
  font-weight: 500;
  letter-spacing: 0.08em;
  font-variant-numeric: tabular-nums;
  color: ${salon.accent};
`;

const FaceToggle = styled.div`
  display: inline-flex;
  align-items: center;
  padding: 2px;
  border-radius: 999px;
  background: ${salon.bg};
  border: 1px solid ${salon.line};
`;

const FaceBtn = styled("button", {
  shouldForwardProp: (prop) => prop !== "$active",
})<{ $active: boolean }>`
  border: 0;
  border-radius: 999px;
  padding: 3px 9px;
  background: ${(p) => (p.$active ? salon.card : "transparent")};
  box-shadow: ${(p) =>
    p.$active ? "0 1px 3px rgba(43, 38, 32, 0.14)" : "none"};
  color: ${(p) => (p.$active ? salon.ink : salon.inkSoft)};
  font-family: ${salon.sans};
  font-size: 0.7rem;
  font-weight: ${(p) => (p.$active ? 600 : 500)};
  cursor: pointer;
  white-space: nowrap;
  transition: background 0.15s ease, color 0.15s ease;

  &:hover {
    color: ${salon.ink};
  }

  &:focus-visible {
    outline: 2px solid ${salon.accent};
    outline-offset: 1px;
  }
`;

const CardTitle = styled.h2`
  font-family: ${salon.serif};
  font-weight: 400;
  font-size: 1.38rem;
  line-height: 1.15;
  color: ${salon.ink};
  margin: 0 0 6px;

  ${mobile} {
    font-size: 1.18rem;
    margin-bottom: 4px;
  }
`;

const CardSubtitle = styled.p`
  font-family: ${salon.sans};
  font-size: 0.82rem;
  line-height: 1.48;
  color: ${salon.inkSoft};
  margin: 0 0 14px;

  ${mobile} {
    font-size: 0.77rem;
    margin-bottom: 10px;
  }
`;

const CardDivider = styled.div`
  height: 1px;
  background: ${salon.line};
  margin-bottom: 12px;
`;

const ModeRow = styled.div`
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 4px;
  padding: 2px;
  border-radius: 999px;
  background: ${salon.bg};
  border: 1px solid ${salon.line};
  margin-bottom: 12px;

  ${mobile} {
    display: none;
  }
`;

const ModeBtn = styled("button", {
  shouldForwardProp: (prop) => prop !== "$active",
})<{ $active: boolean }>`
  border: 0;
  border-radius: 999px;
  padding: 5px 8px;
  background: ${(p) => (p.$active ? salon.card : "transparent")};
  box-shadow: ${(p) =>
    p.$active ? "0 1px 3px rgba(43, 38, 32, 0.12)" : "none"};
  color: ${(p) => (p.$active ? salon.ink : salon.inkSoft)};
  font-family: ${salon.sans};
  font-size: 0.72rem;
  font-weight: ${(p) => (p.$active ? 600 : 400)};
  cursor: pointer;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  transition: background 0.15s ease, color 0.15s ease;

  &:hover {
    color: ${salon.ink};
  }

  &:focus-visible {
    outline: 2px solid ${salon.accent};
    outline-offset: 1px;
  }
`;

const CardCta = styled(Link)`
  width: 100%;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 10px 18px;
  border-radius: 999px;
  background: ${salon.btnBg};
  color: ${salon.btnInk};
  font-family: ${salon.sans};
  font-size: 0.83rem;
  font-weight: 600;
  letter-spacing: 0.01em;
  text-decoration: none;
  transition: background 0.18s ease, transform 0.15s ease, box-shadow 0.18s ease;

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

function loadDecodedImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = "async";
    let settled = false;
    const done = () => {
      if (settled) return;
      settled = true;
      if (typeof img.decode === "function") {
        img.decode().catch(() => {}).then(() => resolve(img));
      } else {
        resolve(img);
      }
    };
    img.onload = done;
    img.onerror = reject;
    img.src = src;
    if (img.complete && img.naturalWidth > 0) done();
  });
}

export function Hero() {
  const t = useTranslations("hero");
  const { designMode, setDesignMode } = useCart();
  const { metal, metalQuery } = useMetalPreference();

  const [canvasReady, setCanvasReady] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [activeCraftStep, setActiveCraftStep] =
    useState<CraftStepKey>("engrave");
  const [phaseMode, setPhaseMode] = useState<"craft" | "settle" | "interactive">(
    "craft"
  );
  const [selectedSlug, setSelectedSlug] = useState<KeepsakeSlug | null>(null);
  const [cardKeepsakeSlug, setCardKeepsakeSlug] =
    useState<KeepsakeSlug>("collar-tags");
  const [hoveredSlug, setHoveredSlug] = useState<KeepsakeSlug | null>(null);
  const [collarFace, setCollarFace] = useState<"front" | "reverse">("front");
  const [stageDims, setStageDims] = useState<{ w: number; h: number }>({
    w: 1280,
    h: 744,
  });

  const runwayRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const groundLayerRef = useRef<HTMLDivElement>(null);
  const craftFillRef = useRef<HTMLSpanElement>(null);
  const pieceOuterRefs = useRef<(HTMLDivElement | null)[]>([]);

  // Animation refs (zero React re-render per scroll/animation frame)
  const targetPRef = useRef<number>(0);
  const currentPRef = useRef<number>(0);
  const metalRef = useRef(metal);
  const targetMetalBlendRef = useRef<number>(metal === "brass" ? 1 : 0);
  const currentMetalBlendRef = useRef<number>(metal === "brass" ? 1 : 0);
  const metalGlintRef = useRef<number>(0);
  const idleTimeRef = useRef<number>(0);
  const inViewportRef = useRef<boolean>(true);
  const imagesRef = useRef<CraftLoadedImages | null>(null);
  const scratchCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const stageDimsRef = useRef<{ w: number; h: number }>({ w: 1280, h: 744 });
  const wakeLoopRef = useRef<() => void>(() => {});
  const reducedRef = useRef<boolean>(false);

  // Sync shared Stainless Steel / Golden Brass preference with canvas & glint sweep
  useEffect(() => {
    const changed = metalRef.current !== metal;
    metalRef.current = metal;
    targetMetalBlendRef.current = metal === "brass" ? 1 : 0;
    if (changed && !reducedRef.current) {
      metalGlintRef.current = 1;
    }
    wakeLoopRef.current();
  }, [metal]);

  // Escape resets active piece selection cleanly back to the ALL 4 overview
  useEffect(() => {
    if (selectedSlug === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setSelectedSlug(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selectedSlug]);

  // Detect prefers-reduced-motion cleanly
  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => {
      reducedRef.current = mq.matches;
      setReducedMotion(mq.matches);
      if (mq.matches) {
        // Under reduced motion, present the interactive 4-keepsake stage directly
        targetPRef.current = 1;
        currentPRef.current = 1;
        setPhaseMode("interactive");
        wakeLoopRef.current();
      }
    };
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  // Measure sticky stage dimensions for pixel-identical canvas <-> DOM handoff
  useEffect(() => {
    const stageEl = stageRef.current;
    if (!stageEl) return;
    const updateDims = () => {
      const w = stageEl.clientWidth || 1280;
      const h = stageEl.clientHeight || 744;
      stageDimsRef.current = { w, h };
      setStageDims((prev) =>
        prev.w === w && prev.h === h ? prev : { w, h }
      );
      wakeLoopRef.current();
    };
    updateDims();
    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== "undefined") {
      ro = new ResizeObserver(updateDims);
      ro.observe(stageEl);
    }
    window.addEventListener("resize", updateDims);
    return () => {
      ro?.disconnect();
      window.removeEventListener("resize", updateDims);
    };
  }, []);

  // Track whether hero runway is onscreen so ambient pinpoint pauses when offscreen
  useEffect(() => {
    const el = runwayRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(
      (entries) => {
        const vis = entries[0]?.isIntersecting ?? true;
        inViewportRef.current = vis;
        if (vis) wakeLoopRef.current();
      },
      { threshold: 0.01 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Scroll -> target progress mapping across the pinned runway
  useEffect(() => {
    function handleScroll() {
      if (reducedRef.current) return;
      const runway = runwayRef.current;
      const stage = stageRef.current;
      if (!runway || !stage) return;
      const rect = runway.getBoundingClientRect();
      const stickyTop = 56;
      const totalTravel = Math.max(1, runway.offsetHeight - stage.offsetHeight);
      const scrolled = stickyTop - rect.top;
      const nextP = clamp01(scrolled / totalTravel);
      if (Math.abs(nextP - targetPRef.current) > 0.0001) {
        targetPRef.current = nextP;
        wakeLoopRef.current();
      }
    }
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Scroll smoothly to a normalized runway progress value
  const scrollToProgress = useCallback((targetP: number) => {
    if (reducedRef.current) {
      targetPRef.current = targetP;
      currentPRef.current = targetP;
      setPhaseMode(
        targetP >= PHASE_BOUNDS.settleEnd
          ? "interactive"
          : targetP >= PHASE_BOUNDS.polishEnd
            ? "settle"
            : "craft"
      );
      if (targetP < PHASE_BOUNDS.engraveEnd) setActiveCraftStep("engrave");
      else if (targetP < PHASE_BOUNDS.cutEnd) setActiveCraftStep("cut");
      else setActiveCraftStep("polish");
      wakeLoopRef.current();
      return;
    }
    const runway = runwayRef.current;
    const stage = stageRef.current;
    if (!runway || !stage || typeof window === "undefined") return;
    const rect = runway.getBoundingClientRect();
    const runwayTopDoc = rect.top + window.scrollY;
    const totalTravel = Math.max(1, runway.offsetHeight - stage.offsetHeight);
    const desiredScrollY = runwayTopDoc - 56 + totalTravel * clamp01(targetP);
    window.scrollTo({ top: Math.max(0, desiredScrollY), behavior: "smooth" });
  }, []);

  // Preload craft disc textures and run synchronized 60fps canvas + settle loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let cancelled = false;
    let rafId = 0;
    let lastTs = 0;
    let lastStep: CraftStepKey = "engrave";
    let lastMode: "craft" | "settle" | "interactive" = reducedRef.current
      ? "interactive"
      : "craft";

    function syncCanvasSize(): number {
      if (!canvas) return 1;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(1, Math.round(canvas.clientWidth * dpr));
      const h = Math.max(1, Math.round(canvas.clientHeight * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      if (!scratchCanvasRef.current) {
        scratchCanvasRef.current = document.createElement("canvas");
      }
      if (
        scratchCanvasRef.current.width !== w ||
        scratchCanvasRef.current.height !== h
      ) {
        scratchCanvasRef.current.width = w;
        scratchCanvasRef.current.height = h;
      }
      return dpr;
    }

    function updateSettleDomNodes(p: number) {
      const { w: sw, h: sh } = stageDimsRef.current;
      const isCompact = sw <= 720;
      const minDim = Math.min(sw, sh);
      const macroSize = computeMacroSize(sw, sh);
      const origin = computeMacroCenter(sw, sh);

      // Post-polish settle interpolation: p = 0.65 -> 0.82
      const settleSpan = Math.max(
        0.01,
        PHASE_BOUNDS.settleEnd - PHASE_BOUNDS.polishEnd
      );
      const rawSettle = clamp01((p - PHASE_BOUNDS.polishEnd) / settleSpan);
      const heroSettleT = easeInOutCubic(rawSettle);
      const showDomLayer = p >= PHASE_BOUNDS.polishEnd - 0.015;

      // Smoothly bring in the warm linen tonal grounding beneath the 4-piece finale
      if (groundLayerRef.current) {
        const groundOpacity = showDomLayer
          ? smoothstep(0.06, 0.86, rawSettle)
          : 0;
        groundLayerRef.current.style.opacity = groundOpacity.toFixed(3);
      }

      for (let i = 0; i < SHOWCASE_KEEPSAKES.length; i++) {
        const item = SHOWCASE_KEEPSAKES[i];
        const outerEl = pieceOuterRefs.current[i];

        const restX =
          (isCompact ? item.restMobile[0] : item.restDesktop[0]) * 0.01 * sw;
        const restY =
          (isCompact ? item.restMobile[1] : item.restDesktop[1]) * 0.01 * sh;

        // Rest box dimensions preserving each render's clean native aspect ratio
        const restW = isCompact
          ? sw * item.restWidthMobile
          : minDim * item.restWidthDesktop;
        const restH = restW / item.aspect;

        if (!outerEl) continue;

        if (!showDomLayer) {
          outerEl.style.opacity = "0";
          outerEl.style.visibility = "hidden";
          continue;
        }

        outerEl.style.visibility = "visible";
        outerEl.style.width = `${restW.toFixed(1)}px`;
        outerEl.style.height = `${restH.toFixed(1)}px`;

        if (i === 0) {
          // Piece 01 (Collar Tag) takes over seamlessly at exact macro center & scale,
          // then settles calmly along a straight damped glide into its resting slot.
          const curX = lerp(origin.x, restX, heroSettleT);
          const curY = lerp(origin.y, restY, heroSettleT);
          const baseScale = lerp(
            macroSize / Math.max(1, restW),
            1,
            heroSettleT
          );
          const entryOpacity = smoothstep(
            PHASE_BOUNDS.polishEnd - 0.005,
            PHASE_BOUNDS.polishEnd + 0.025,
            p
          );
          outerEl.style.opacity = entryOpacity.toFixed(3);
          outerEl.style.transform = `translate3d(${(curX - restW * 0.5).toFixed(
            1
          )}px, ${(curY - restH * 0.5).toFixed(1)}px, 0) scale(${baseScale.toFixed(
            4
          )})`;
        } else {
          // Pieces 02-04 fade and glide gently into place around the settling hero disc.
          // Right-hand pieces (Necklace, Bracelet) materialize first while Collar Tag
          // clears center-left, then Keychain glides in cleanly with zero overlap.
          const staggerByIndex = [0, 0.46, 0.22, 0.34] as const;
          const staggerStart = staggerByIndex[i] ?? 0.24;
          const pieceProgress = clamp01(
            (rawSettle - staggerStart) / Math.max(0.12, 1 - staggerStart)
          );
          const pieceEase = easeOutCubic(pieceProgress);

          const offsetX = isCompact ? 0 : item.entryOffsetDesktop[0];
          const offsetY = isCompact ? 18 : item.entryOffsetDesktop[1];
          const curX = lerp(restX + offsetX, restX, pieceEase);
          const curY = lerp(restY + offsetY, restY, pieceEase);
          const baseScale = lerp(0.92, 1, pieceEase);
          const entryOpacity = smoothstep(0.0, 0.78, pieceProgress);

          outerEl.style.opacity = entryOpacity.toFixed(3);
          outerEl.style.transform = `translate3d(${(curX - restW * 0.5).toFixed(
            1
          )}px, ${(curY - restH * 0.5).toFixed(1)}px, 0) scale(${baseScale.toFixed(
            4
          )})`;
        }
      }
    }

    function paintFrame(ts: number): boolean {
      if (!canvas || !ctx) return false;
      const dpr = syncCanvasSize();
      const dt = lastTs ? Math.min(0.05, (ts - lastTs) / 1000) : 0.016;
      lastTs = ts;

      let animating = false;

      // 1) Restrained damped scroll progress
      if (reducedRef.current) {
        currentPRef.current = targetPRef.current;
      } else {
        const delta = targetPRef.current - currentPRef.current;
        if (Math.abs(delta) < 0.0003) {
          currentPRef.current = targetPRef.current;
        } else {
          currentPRef.current += delta * 0.11;
          animating = true;
        }
      }

      // 2) Smooth Steel <-> Brass blend & catchlight glint
      if (reducedRef.current) {
        currentMetalBlendRef.current = targetMetalBlendRef.current;
        metalGlintRef.current = 0;
      } else {
        const md = targetMetalBlendRef.current - currentMetalBlendRef.current;
        if (Math.abs(md) < 0.002) {
          currentMetalBlendRef.current = targetMetalBlendRef.current;
        } else {
          currentMetalBlendRef.current += md * 0.14;
          animating = true;
        }
        if (metalGlintRef.current > 0.01) {
          metalGlintRef.current *= 0.9;
          animating = true;
        } else {
          metalGlintRef.current = 0;
        }
      }

      const p = currentPRef.current;

      // 3) Calm idle laser pinpoint micro-sweep strictly during 01 Engrave while onscreen
      if (
        !reducedRef.current &&
        inViewportRef.current &&
        p < PHASE_BOUNDS.engraveEnd
      ) {
        idleTimeRef.current += dt * 1.45;
        animating = true;
      }

      // Update single hairline progress rule across Craft Intro [0 .. PHASE_BOUNDS.polishEnd]
      if (craftFillRef.current) {
        const craftNorm = clamp01(p / PHASE_BOUNDS.polishEnd);
        craftFillRef.current.style.setProperty(
          "--craft-p",
          Math.max(0.06, craftNorm).toFixed(4)
        );
      }

      // Discrete React state updates only on phase boundary crossings
      const nextStep: CraftStepKey =
        p < PHASE_BOUNDS.engraveEnd
          ? "engrave"
          : p < PHASE_BOUNDS.cutEnd
            ? "cut"
            : "polish";
      if (nextStep !== lastStep) {
        lastStep = nextStep;
        setActiveCraftStep(nextStep);
      }

      const nextMode: "craft" | "settle" | "interactive" =
        p < PHASE_BOUNDS.polishEnd
          ? "craft"
          : p < PHASE_BOUNDS.settleEnd
            ? "settle"
            : "interactive";
      if (nextMode !== lastMode) {
        const leftInteractive =
          lastMode === "interactive" && nextMode !== "interactive";
        lastMode = nextMode;
        setPhaseMode(nextMode);
        if (leftInteractive) {
          setSelectedSlug(null);
          setHoveredSlug(null);
        }
      }

      // Render macro Craft Intro on canvas
      if (imagesRef.current && scratchCanvasRef.current) {
        renderCraftIntroFrame({
          ctx,
          scratch: scratchCanvasRef.current,
          width: canvas.width,
          height: canvas.height,
          dpr,
          progress: p,
          metalBlend: currentMetalBlendRef.current,
          metal: metalRef.current,
          metalGlint: metalGlintRef.current,
          idleTime: idleTimeRef.current,
          reducedMotion: reducedRef.current,
          images: imagesRef.current,
        });
      }

      // Update settled DOM positions for the 4 keepsakes
      updateSettleDomNodes(p);

      return animating;
    }

    function tick(ts: number) {
      rafId = 0;
      if (cancelled) return;
      const more = paintFrame(ts);
      if (more) {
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

    Promise.all([
      loadDecodedImage(COLLAR_BLANK_ASSETS.steel),
      loadDecodedImage(COLLAR_BLANK_ASSETS.brass),
      loadDecodedImage(SHOWCASE_KEEPSAKES[0].assets.steel),
      loadDecodedImage(SHOWCASE_KEEPSAKES[0].assets.brass),
    ])
      .then(([blankSteel, blankBrass, frontSteel, frontBrass]) => {
        if (cancelled) return;
        imagesRef.current = {
          blankSteel,
          blankBrass,
          frontSteel,
          frontBrass,
        };
        const more = paintFrame(performance.now());
        setCanvasReady(true);
        if (more) wakeLoop();
      })
      .catch(() => {
        // Fallback image stays gracefully visible if canvas images fail
      });

    // Also position DOM nodes on initial mount (especially for reduced motion)
    updateSettleDomNodes(currentPRef.current);

    return () => {
      cancelled = true;
      wakeLoopRef.current = () => {};
      if (rafId !== 0) window.cancelAnimationFrame(rafId);
    };
  }, []);

  const isInteractive = phaseMode === "interactive" || reducedMotion;
  const isCompact = stageDims.w <= 720;
  const hasSelection = selectedSlug !== null;
  const isCardVisible = isInteractive && hasSelection;

  const focusedKeepsake =
    selectedSlug !== null
      ? (SHOWCASE_KEEPSAKES.find((k) => k.slug === selectedSlug) ?? null)
      : null;

  const cardKeepsake =
    SHOWCASE_KEEPSAKES.find((k) => k.slug === cardKeepsakeSlug) ??
    SHOWCASE_KEEPSAKES[0];

  const handlePieceSelect = useCallback(
    (slug: KeepsakeSlug, toggleIfAlreadySelected = false) => {
      if (phaseMode !== "interactive" && !reducedRef.current) {
        setSelectedSlug(slug);
        setCardKeepsakeSlug(slug);
        scrollToProgress(0.94);
        return;
      }
      if (toggleIfAlreadySelected && selectedSlug === slug) {
        setSelectedSlug(null);
      } else {
        setSelectedSlug(slug);
        setCardKeepsakeSlug(slug);
      }
    },
    [phaseMode, selectedSlug, scrollToProgress]
  );

  const handleResetToAll = useCallback(() => {
    setSelectedSlug(null);
    setHoveredSlug(null);
  }, []);

  const handleRailKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLButtonElement>, idx: number) => {
      let nextIdx = -1;
      if (e.key === "ArrowDown" || e.key === "ArrowRight") {
        nextIdx = (idx + 1) % SHOWCASE_KEEPSAKES.length;
      } else if (e.key === "ArrowUp" || e.key === "ArrowLeft") {
        nextIdx =
          (idx - 1 + SHOWCASE_KEEPSAKES.length) % SHOWCASE_KEEPSAKES.length;
      } else if (e.key === "Home") {
        nextIdx = 0;
      } else if (e.key === "End") {
        nextIdx = SHOWCASE_KEEPSAKES.length - 1;
      }
      if (nextIdx === -1) return;
      e.preventDefault();
      handlePieceSelect(SHOWCASE_KEEPSAKES[nextIdx].slug, false);
      const list = e.currentTarget.closest('[role="tablist"]');
      const buttons = list?.querySelectorAll<HTMLButtonElement>('[role="tab"]');
      buttons?.[nextIdx]?.focus();
    },
    [handlePieceSelect]
  );

  // Switch top-left copy cleanly as soon as the post-polish settle transition begins
  const phaseCaptionText =
    phaseMode === "craft" && !reducedMotion
      ? t(`craftSteps.${activeCraftStep}.caption`)
      : t("craftSteps.collectionCaption");

  const commissionHref = `/shop/${cardKeepsake.slug}?metal=${encodeURIComponent(
    metalQuery
  )}#upload`;

  return (
    <HeroRunway ref={runwayRef} aria-label={t("eyebrow")}>
      <StickyStage ref={stageRef}>
        <AtelierFrameLines aria-hidden="true" />

        {/* Warm linen tonal grounding & tabletop hairline behind the 4-piece finale */}
        <FinaleGroundLayer ref={groundLayerRef} aria-hidden="true">
          <FinaleTonalPool />
          <FinaleGroundDatum $quiet={hasSelection} />
        </FinaleGroundLayer>

        {/* Stage Heading (with italic Inria Serif accent word) + Shared Metal Toggle */}
        <StageHeader>
          <HeadingBlock>
            <StageHeading>
              {t("titleLine1")}
              <br />
              {t("titleLine2Pre")}
              <em>{t("titleLine2Accent")}</em>
              {t("titleLine2Post")}
            </StageHeading>
            <PhaseCaption>{phaseCaptionText}</PhaseCaption>
          </HeadingBlock>

          <TopControlSlot>
            <MetalToggle compact={isCompact} />
          </TopControlSlot>
        </StageHeader>

        {/* Instant SSR fallback plate before canvas paints frame 0 */}
        <InitialFallbackWrap
          $hidden={canvasReady || reducedMotion}
          aria-hidden="true"
        >
          <NextImage
            src={
              metal === "brass"
                ? SHOWCASE_KEEPSAKES[0].assets.brass
                : SHOWCASE_KEEPSAKES[0].assets.steel
            }
            alt=""
            width={1024}
            height={1024}
            priority
          />
        </InitialFallbackWrap>

        {/* Macro Craft Intro Canvas: 01 Engrave / 02 Cut / 03 Polish */}
        <CraftCanvas
          ref={canvasRef}
          $ready={canvasReady && !reducedMotion}
          aria-hidden="true"
        />

        {/* 4 Clickable Keepsakes settling cleanly into the Interactive Finale */}
        <KeepsakeStageLayer>
          {SHOWCASE_KEEPSAKES.map((item, i) => {
            const isSelected = selectedSlug === item.slug;
            const isFocused = isInteractive && isSelected;
            const isDimmed = isInteractive && hasSelection && !isSelected;
            const isHovered = isInteractive && hoveredSlug === item.slug;

            const restPt = isCompact ? item.restMobile : item.restDesktop;
            const focusPt = isCompact ? item.focusMobile : item.focusDesktop;
            const nudgeX = ((focusPt[0] - restPt[0]) / 100) * stageDims.w;
            const nudgeY = ((focusPt[1] - restPt[1]) / 100) * stageDims.h;

            const activeFocusX = focusedKeepsake
              ? (isCompact
                  ? focusedKeepsake.focusMobile
                  : focusedKeepsake.focusDesktop)[0]
              : 50;

            const dimNudgeX = isCompact
              ? 0
              : restPt[0] < activeFocusX
                ? item.slug === "collar-tags"
                  ? -Math.min(64, stageDims.w * 0.05)
                  : -Math.min(104, stageDims.w * 0.082)
                : item.slug === "bracelets"
                  ? Math.min(72, stageDims.w * 0.056)
                  : Math.min(106, stageDims.w * 0.083);

            const pieceName = t(`keepsakes.${item.msgKey}.name`);
            const showReverse = Boolean(
              item.hasReverse && collarFace === "reverse"
            );
            const shadowMode = isFocused
              ? "focused"
              : isDimmed
                ? "dimmed"
                : "rest";

            return (
              <PieceTrajectorySlot
                key={item.slug}
                ref={(el) => {
                  pieceOuterRefs.current[i] = el;
                }}
                style={{ zIndex: isFocused ? 6 : isHovered ? 5 : 4 }}
              >
                <PieceVisualWrap
                  $focused={isFocused}
                  $dimmed={isDimmed}
                  $hovered={isHovered}
                  $zoomScale={isCompact ? 1.56 : item.zoomScale}
                  $nudgeX={nudgeX}
                  $nudgeY={nudgeY}
                  $dimNudgeX={dimNudgeX}
                >
                  {/* Soft contact shadow anchored beneath each piece's opaque silhouette */}
                  <PieceContactShadow
                    $left={item.hitBox.left + item.hitBox.width * 0.08}
                    $top={Math.min(92, item.hitBox.top + item.hitBox.height - 2)}
                    $width={item.hitBox.width * 0.84}
                    $focused={isFocused}
                    $dimmed={isDimmed}
                    aria-hidden="true"
                  />

                  <PieceMediaWrap $blurred={isDimmed && !isHovered}>
                    {item.hasReverse && item.reverseAssets ? (
                      <>
                        <FaceLayer $active={!showReverse} $side="front">
                          <MetalCrossfadeImg
                            src={item.assets.steel}
                            alt={`${pieceName} — ${t("dock.steel")}`}
                            $visible={metal === "steel"}
                            $shadow={shadowMode}
                            decoding="async"
                          />
                          <MetalCrossfadeImg
                            src={item.assets.brass}
                            alt={`${pieceName} — ${t("dock.brass")}`}
                            $visible={metal === "brass"}
                            $shadow={shadowMode}
                            decoding="async"
                          />
                        </FaceLayer>
                        <FaceLayer $active={showReverse} $side="reverse">
                          <MetalCrossfadeImg
                            src={item.reverseAssets.steel}
                            alt={`${pieceName} ${t("controls.reverse")} — ${t(
                              "dock.steel"
                            )}`}
                            $visible={metal === "steel"}
                            $shadow={shadowMode}
                            decoding="async"
                          />
                          <MetalCrossfadeImg
                            src={item.reverseAssets.brass}
                            alt={`${pieceName} ${t("controls.reverse")} — ${t(
                              "dock.brass"
                            )}`}
                            $visible={metal === "brass"}
                            $shadow={shadowMode}
                            decoding="async"
                          />
                        </FaceLayer>
                      </>
                    ) : (
                      <>
                        <MetalCrossfadeImg
                          src={item.assets.steel}
                          alt={`${pieceName} — ${t("dock.steel")}`}
                          $visible={metal === "steel"}
                          $shadow={shadowMode}
                          decoding="async"
                        />
                        <MetalCrossfadeImg
                          src={item.assets.brass}
                          alt={`${pieceName} — ${t("dock.brass")}`}
                          $visible={metal === "brass"}
                          $shadow={shadowMode}
                          decoding="async"
                        />
                      </>
                    )}
                  </PieceMediaWrap>

                  {/* Tight opaque-metal hit button so transparent margins never block neighbors */}
                  <PieceHitButton
                    type="button"
                    data-piece-slug={item.slug}
                    $interactive={isInteractive}
                    $left={item.hitBox.left}
                    $top={item.hitBox.top}
                    $width={item.hitBox.width}
                    $height={item.hitBox.height}
                    $radius={item.hitBox.radius ?? "16px"}
                    tabIndex={isInteractive ? 0 : -1}
                    aria-pressed={isSelected}
                    aria-label={t("controls.inspectPiece", { name: pieceName })}
                    onMouseEnter={() => setHoveredSlug(item.slug)}
                    onMouseLeave={() =>
                      setHoveredSlug((cur) => (cur === item.slug ? null : cur))
                    }
                    onClick={() => handlePieceSelect(item.slug, true)}
                  />

                  {/* Whisper-quiet hairline pin cleanly offset from piece rims */}
                  <HairlinePin
                    $active={isHovered}
                    $visible={isInteractive && !isFocused}
                    $dimmed={isDimmed}
                    $side={item.pinSide}
                    $left={item.pinPos[0]}
                    $top={item.pinPos[1]}
                    aria-hidden="true"
                  >
                    <PinPoint $active={isHovered} />
                    <PinStem $active={isHovered} />
                    <PinNum $active={isHovered}>{item.index}</PinNum>
                  </HairlinePin>
                </PieceVisualWrap>
              </PieceTrajectorySlot>
            );
          })}
        </KeepsakeStageLayer>

        {/* Minimal JetBrains Mono Craft Step Rail + Single Hairline Progress Rule */}
        <CraftRailDock
          $visible={phaseMode === "craft" && !reducedMotion}
          role="navigation"
          aria-label={t("controls.craftRailAria")}
        >
          <CraftStepRow>
            {CRAFT_STEPS.map((step, idx) => {
              const isCurrent = activeCraftStep === step.key;
              const align =
                idx === 0 ? "left" : idx === 2 ? "right" : "center";
              return (
                <CraftStepBtn
                  key={step.key}
                  type="button"
                  $active={isCurrent}
                  $align={align}
                  aria-current={isCurrent ? "step" : undefined}
                  onClick={() => scrollToProgress(step.targetProgress)}
                >
                  <StepNumAccent $active={isCurrent}>{step.num}</StepNumAccent>
                  <span>{t(`craftSteps.${step.key}.label`)}</span>
                </CraftStepBtn>
              );
            })}
          </CraftStepRow>
          <SingleProgressTrack aria-hidden="true">
            <SingleProgressFill ref={craftFillRef} />
          </SingleProgressTrack>
        </CraftRailDock>

        <ScrollCueRow
          href="#shop"
          $hidden={phaseMode !== "craft" || reducedMotion}
          onClick={(e) => {
            if (!reducedMotion && phaseMode === "craft") {
              e.preventDefault();
              scrollToProgress(0.94);
            }
          }}
        >
          <span>{t("scrollHint")}</span>
          <ArrowDownIcon size={13} />
        </ScrollCueRow>

        {/* Right-Side Selector Rail (synced with 4 keepsakes & floating bottom-left card) */}
        <SelectorRail
          $visible={isInteractive}
          $cardOpen={isCardVisible}
          aria-label={t("controls.keepsakeRailAria")}
        >
          <SelectorList
            role="tablist"
            aria-label={t("controls.keepsakeRailAria")}
          >
            {SHOWCASE_KEEPSAKES.map((item, idx) => {
              const isSelected = selectedSlug === item.slug;
              const isTabStop =
                isInteractive &&
                (isSelected || (selectedSlug === null && idx === 0));
              return (
                <SelectorBtn
                  key={item.slug}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  tabIndex={isTabStop ? 0 : -1}
                  $active={isSelected}
                  onClick={() => handlePieceSelect(item.slug, isCompact)}
                  onKeyDown={(e) => handleRailKeyDown(e, idx)}
                >
                  <SelectorLeft>
                    <SelectorIdx $active={isSelected}>{item.index}</SelectorIdx>
                    <SelectorName $active={isSelected}>
                      {t(`keepsakes.${item.msgKey}.name`)}
                    </SelectorName>
                  </SelectorLeft>
                  <SelectorPrice $active={isSelected}>
                    ${item.price}
                  </SelectorPrice>
                </SelectorBtn>
              );
            })}
          </SelectorList>

          <RailFooterControls>
            {!reducedMotion && (
              <RailMicroBtn
                type="button"
                onClick={() => scrollToProgress(0.08)}
              >
                ↑ {t("controls.backToCraft")}
              </RailMicroBtn>
            )}
            <RailMicroBtn
              type="button"
              $active={!hasSelection}
              aria-pressed={!hasSelection}
              onClick={handleResetToAll}
            >
              {t("controls.viewAll")}
            </RailMicroBtn>
          </RailFooterControls>
        </SelectorRail>

        {/* Floating Bottom-Left Card (shown only when a keepsake is actively selected) */}
        <FloatingCard $visible={isCardVisible} aria-hidden={!isCardVisible}>
          <CardTopRow>
            <CardMetaMono>
              {cardKeepsake.index} · ${cardKeepsake.price}
            </CardMetaMono>
            {cardKeepsake.hasReverse && (
              <FaceToggle role="group" aria-label={t("controls.faceAria")}>
                <FaceBtn
                  type="button"
                  tabIndex={isCardVisible ? 0 : -1}
                  $active={collarFace === "front"}
                  aria-pressed={collarFace === "front"}
                  onClick={() => setCollarFace("front")}
                >
                  {t("controls.front")}
                </FaceBtn>
                <FaceBtn
                  type="button"
                  tabIndex={isCardVisible ? 0 : -1}
                  $active={collarFace === "reverse"}
                  aria-pressed={collarFace === "reverse"}
                  onClick={() => setCollarFace("reverse")}
                >
                  {t("controls.reverse")}
                </FaceBtn>
              </FaceToggle>
            )}
          </CardTopRow>

          <CardTitle>
            {t(`keepsakes.${cardKeepsake.msgKey}.name`)}
          </CardTitle>
          <CardSubtitle>
            {t(`keepsakes.${cardKeepsake.msgKey}.subtitle`)}
          </CardSubtitle>

          <CardDivider aria-hidden="true" />

          <ModeRow role="group" aria-label={t("dock.modeAria")}>
            <ModeBtn
              type="button"
              tabIndex={isCardVisible ? 0 : -1}
              $active={designMode === "preview"}
              aria-pressed={designMode === "preview"}
              onClick={() => setDesignMode("preview")}
            >
              {t("dock.designWithUs")}
            </ModeBtn>
            <ModeBtn
              type="button"
              tabIndex={isCardVisible ? 0 : -1}
              $active={designMode === "skip"}
              aria-pressed={designMode === "skip"}
              onClick={() => setDesignMode("skip")}
            >
              {t("dock.leaveItToUs")}
            </ModeBtn>
          </ModeRow>

          <CardCta
            href={commissionHref}
            tabIndex={isCardVisible ? 0 : -1}
            onClick={() => setDesignMode(designMode)}
          >
            <span>{t("ctaPrimary")}</span>
            <ArrowRightIcon size={14} />
          </CardCta>
        </FloatingCard>
      </StickyStage>
    </HeroRunway>
  );
}
