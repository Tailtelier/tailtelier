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
  { key: "engraving", progress: 0.62 },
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

// Extended sticky scroll runway (+1280px travel) pacing the four paulownia-box
// stages smoothly across proofing, dual-pass engraving sheen, and twin-metal heirloom reveal.
const HeroRunway = styled.section`
  position: relative;
  height: calc(min(calc(100svh - 56px), 860px) + 1280px);
  background: ${salon.bg};

  @media (prefers-reduced-motion: reduce) {
    height: auto;
  }

  ${mobile} {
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

  @media (prefers-reduced-motion: reduce) {
    position: relative;
    top: 0;
  }

  ${mobile} {
    position: relative;
    top: 0;
    height: auto;
    min-height: 0;
    max-height: none;
  }
`;

const VisualLayer = styled.div`
  position: absolute;
  inset: 0 0 48px 0;
  overflow: hidden;
  background: ${salon.bg};

  ${mobile} {
    position: relative;
    inset: auto;
    width: 100%;
    height: clamp(316px, 42svh, 404px);
  }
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

  ${mobile} {
    object-position: 49% 46%;
  }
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

const MobileVisualFade = styled.div`
  display: none;

  ${mobile} {
    display: block;
    position: absolute;
    left: 0;
    right: 0;
    bottom: 0;
    height: 64px;
    pointer-events: none;
    background: linear-gradient(
      180deg,
      rgba(33, 21, 16, 0) 0%,
      rgba(33, 21, 16, 0.72) 72%,
      rgba(40, 26, 20, 0.96) 100%
    );
  }
`;

// Warm candlelit lower chestnut scrim ensuring AAA legibility beneath headline and dock
// while letting the pale paulownia wood tray glow cleanly above.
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
    display: none;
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
    flex-direction: row;
    justify-content: space-between;
    align-items: center;
    padding: 6px 12px;
    gap: 4px;
    border-top: 1px solid ${salon.line};
    border-bottom: 1px solid ${salon.line};
    background: ${salon.bgElevated};

    &::before {
      display: none;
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
    display: none;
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
    padding: 4px 2px;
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
    font-size: 0.71rem;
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
    padding: 12px 16px 18px;
    gap: 11px;
    background: ${salon.bg};
  }
`;

const HeroCopy = styled.div`
  display: flex;
  flex-direction: column;
  gap: 12px;
  max-width: 500px;

  ${mobile} {
    gap: 6px;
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
    font-size: clamp(1.82rem, 7.2vw, 2.2rem);
    text-shadow: none;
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
    text-shadow: none;
    font-size: 0.84rem;
    line-height: 1.44;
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
    padding: 10px;
    gap: 7px;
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
    padding: 6px 8px;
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
    gap: 6px;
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
    height: auto;
    min-height: 48px;
    padding: 12px 18px;
    line-height: 1.45;
  }
`;

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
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
    base: HTMLImageElement | null;
    blank: HTMLImageElement | null;
    brass: HTMLImageElement | null;
    steel: HTMLImageElement | null;
  }>({ base: null, blank: null, brass: null, steel: null });

  useEffect(() => {
    const nextTarget = selectedMetal === "brass" ? 1 : 0;
    if (metalTargetRef.current !== nextTarget) {
      metalTargetRef.current = nextTarget;
      engagedRef.current = true;
      kickRenderRef.current?.();
    }
  }, [selectedMetal]);

  // Preload and decode the 4 pixel-registered paulownia tray and medallion plates
  // quietly in the background without triggering any visual swap on resting load.
  useEffect(() => {
    let cancelled = false;
    const sources: Record<keyof typeof imgsRef.current, string> = {
      base: "/urushi/kiri-tray-base.png",
      blank: "/urushi/medallion-blank.png",
      brass: "/urushi/medallion-brass.png",
      steel: "/urushi/medallion-steel.png",
    };

    const entries = Object.entries(sources) as [
      keyof typeof imgsRef.current,
      string,
    ][];

    Promise.all(
      entries.map(
        ([key, src]) =>
          new Promise<void>((resolve) => {
            const img = new Image();
            img.decoding = "async";
            const finish = () => {
              if (!cancelled) {
                imgsRef.current[key] = img;
              }
              resolve();
            };
            img.onload = () => {
              if (typeof img.decode === "function") {
                img.decode().then(finish, finish);
              } else {
                finish();
              }
            };
            img.onerror = () => resolve();
            img.src = src;
          })
      )
    ).then(() => {
      if (cancelled) return;
      const { base, blank, brass, steel } = imgsRef.current;
      if (!base || !blank || !brass || !steel) return;
      platesLoadedRef.current = true;
      if (engagedRef.current) {
        kickRenderRef.current?.();
      }
    });

    return () => {
      cancelled = true;
    };
  }, []);

  // Sync scroll progress inside the extended sticky runway to target scrub progress.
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
      const isNarrow = window.innerWidth <= 720;
      const stageH =
        stageRef.current?.offsetHeight ??
        Math.min(window.innerHeight - 56, 860);
      const totalTravel = isNarrow
        ? Math.max(260, (visualRef.current?.offsetHeight ?? 350) * 1.15)
        : Math.max(1, el.offsetHeight - stageH);
      const scrolled = Math.max(0, 56 - rect.top);

      if (scrolled > 14 && manualOverrideRef.current !== null) {
        manualOverrideRef.current = null;
      }

      if (manualOverrideRef.current !== null) return;

      const rawS = clamp01(scrolled / totalTravel);
      // Hold Stage 04 calmly over the last ~8% of desktop travel before releasing into Shop
      const pacedS = isNarrow ? rawS : clamp01(rawS / 0.92);
      const nextTarget = 0.34 + pacedS * 0.66;
      if (Math.abs(nextTarget - targetPRef.current) > 0.0004 || engagedRef.current) {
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

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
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

    function drawMedallionWithShadow(
      c: CanvasRenderingContext2D,
      img: HTMLImageElement,
      cx: number,
      cy: number,
      drawSize: number,
      rotRad: number,
      shadowOpacity: number,
      alpha = 1
    ) {
      if (alpha <= 0.005) return;
      c.save();
      c.globalAlpha = alpha;
      c.translate(cx, cy);

      // Soft warm wood-bed contact shadow directly beneath the solid-metal disc
      const discR = drawSize * 0.43;
      if (shadowOpacity > 0.01) {
        const shGrad = c.createRadialGradient(
          discR * 0.08,
          discR * 0.14,
          discR * 0.46,
          discR * 0.08,
          discR * 0.14,
          discR * 1.18
        );
        shGrad.addColorStop(0, `rgba(26, 14, 7, ${0.56 * shadowOpacity})`);
        shGrad.addColorStop(0.68, `rgba(26, 14, 7, ${0.24 * shadowOpacity})`);
        shGrad.addColorStop(1, "rgba(26, 14, 7, 0)");
        c.fillStyle = shGrad;
        c.beginPath();
        c.arc(discR * 0.08, discR * 0.14, discR * 1.18, 0, Math.PI * 2);
        c.fill();
      }

      c.rotate(rotRad);
      c.drawImage(img, -drawSize * 0.5, -drawSize * 0.535, drawSize, drawSize);
      c.restore();
    }

    function paintCurrentFrame() {
      if (!canvas || !ctx || !platesLoadedRef.current || !engagedRef.current) {
        return false;
      }
      const { base, blank, brass, steel } = imgsRef.current;
      if (!base || !blank || !brass || !steel) return false;

      resize();

      const target = targetPRef.current;
      const mTarget = metalTargetRef.current;
      if (reduced) {
        currentPRef.current = target;
        metalMixRef.current = mTarget;
      } else {
        currentPRef.current += (target - currentPRef.current) * 0.095;
        if (Math.abs(target - currentPRef.current) < 0.0004) {
          currentPRef.current = target;
        }
        metalMixRef.current += (mTarget - metalMixRef.current) * 0.15;
        if (Math.abs(mTarget - metalMixRef.current) < 0.001) {
          metalMixRef.current = mTarget;
        }
      }

      const p = currentPRef.current;
      const brassWeight = metalMixRef.current;

      if (railFillRef.current) {
        railFillRef.current.style.transform = `scaleY(${clamp01(p)})`;
      }

      const nextStage: StageKey =
        p < 0.17
          ? "photo"
          : p < 0.48
            ? "proof"
            : p < 0.78
              ? "engraving"
              : "heirloom";
      if (nextStage !== lastStageRef.current) {
        lastStageRef.current = nextStage;
        setActiveStage(nextStage);
      }

      const cw = canvas.width;
      const ch = canvas.height;
      ctx.clearRect(0, 0, cw, ch);

      // Compute object-fit: cover rect matching FallbackPlate's focal position on desktop & mobile
      const isNarrow = canvas.clientWidth <= 720;
      const focalX = isNarrow ? 0.49 : 0.5;
      const focalY = isNarrow ? 0.46 : 0.5;
      const imgAspect = base.naturalWidth / base.naturalHeight;
      const canvasAspect = cw / ch;
      let coverW = cw;
      let coverH = ch;
      let ox = 0;
      let oy = 0;
      if (canvasAspect > imgAspect) {
        coverW = cw;
        coverH = cw / imgAspect;
        oy = (ch - coverH) * focalY;
      } else {
        coverH = ch;
        coverW = ch * imgAspect;
        ox = (cw - coverW) * focalX;
      }

      // Deliberate candlelit camera push-in as visitor scrubs through engraving & heirloom stages
      const zoom = 1 + smoothstep(0.34, 1.0, p) * 0.048;
      ctx.save();
      ctx.translate(cw * 0.5, ch * 0.5);
      ctx.scale(zoom, zoom);
      ctx.translate(-cw * 0.5, -ch * 0.5);

      ctx.drawImage(base, ox, oy, coverW, coverH);

      // Registered medallion center & scale inside the right side of the paulownia tray
      const baseCx = ox + coverW * 0.576;
      const baseCy = oy + coverH * 0.326;
      const drawSize = coverH * 0.312;
      const discRadius = drawSize * 0.43;

      const etchReveal = smoothstep(0.02, 0.32, p);
      const proofLinesDraw = smoothstep(0.08, 0.34, p);
      const proofLinesFade = 1 - smoothstep(0.38, 0.56, p);
      const sheenPrimary = smoothstep(0.42, 0.64, p);
      const sheenSecondary = smoothstep(0.56, 0.74, p);
      const twinSplitRaw = smoothstep(0.7, 0.98, p);
      const twinSplit = 1 - Math.pow(1 - twinSplitRaw, 2);

      if (twinSplit > 0.005) {
        // STAGE 04: Twin heirloom glide displaying solid stainless steel & golden brass together
        const leftDx = -discRadius * 0.64 * twinSplit;
        const leftDy = -discRadius * 0.13 * twinSplit;
        const rightDx = discRadius * 0.44 * twinSplit;
        const rightDy = discRadius * 0.17 * twinSplit;
        const scale = 1 - 0.075 * twinSplit;

        const backImg = brassWeight >= 0.5 ? steel : brass;
        const frontImg = brassWeight >= 0.5 ? brass : steel;

        drawMedallionWithShadow(
          ctx,
          backImg,
          baseCx + leftDx,
          baseCy + leftDy,
          drawSize * scale,
          -0.075 * twinSplit,
          0.9,
          1
        );
        drawMedallionWithShadow(
          ctx,
          frontImg,
          baseCx + rightDx,
          baseCy + rightDy,
          drawSize * scale,
          0.055 * twinSplit,
          1.0,
          1
        );
      } else {
        // STAGE 01 -> 02 -> 03: Pixel-registered medallion resting on pale paulownia wood
        drawMedallionWithShadow(ctx, blank, baseCx, baseCy, drawSize, 0, 1.0, 1);

        if (etchReveal > 0.004) {
          const sweepX =
            baseCx - discRadius * 1.35 + discRadius * 2.7 * etchReveal;

          ctx.save();
          ctx.beginPath();
          ctx.moveTo(baseCx - drawSize, baseCy - drawSize);
          ctx.lineTo(sweepX + discRadius * 0.22, baseCy - drawSize);
          ctx.lineTo(sweepX - discRadius * 0.22, baseCy + drawSize);
          ctx.lineTo(baseCx - drawSize, baseCy + drawSize);
          ctx.closePath();
          ctx.clip();

          // Smooth cross-blend between Stainless Steel and Golden Brass when toggled
          if (brassWeight < 0.995) {
            drawMedallionWithShadow(
              ctx,
              steel,
              baseCx,
              baseCy,
              drawSize,
              0,
              0,
              1
            );
          }
          if (brassWeight > 0.005) {
            drawMedallionWithShadow(
              ctx,
              brass,
              baseCx,
              baseCy,
              drawSize,
              0,
              0,
              brassWeight
            );
          }

          // Warm gold-leaf scanline during Stage 01 -> 02 engraving reveal
          if (etchReveal > 0.02 && etchReveal < 0.98) {
            const beamAlpha = Math.sin(etchReveal * Math.PI) * 0.65;
            ctx.save();
            ctx.strokeStyle = `rgba(232, 191, 118, ${beamAlpha})`;
            ctx.lineWidth = Math.max(1.4, discRadius * 0.015);
            ctx.beginPath();
            ctx.moveTo(sweepX + discRadius * 0.22, baseCy - discRadius * 1.05);
            ctx.lineTo(sweepX - discRadius * 0.22, baseCy + discRadius * 1.05);
            ctx.stroke();
            ctx.restore();
          }

          ctx.restore();
        }

        // Dual-pass warm candlelit sheen across the hand-finished relief during Stage 03 Engraving
        const drawSheenPass = (phase: number, peakAlpha: number, widthFactor: number) => {
          if (phase <= 0.01 || phase >= 0.99) return;
          const sheenAlpha = Math.sin(phase * Math.PI) * peakAlpha;
          const sheenX = baseCx - discRadius * 1.35 + discRadius * 2.7 * phase;
          ctx.save();
          ctx.beginPath();
          ctx.arc(baseCx, baseCy, discRadius * 0.96, 0, Math.PI * 2);
          ctx.clip();
          const grad = ctx.createLinearGradient(
            sheenX - discRadius * widthFactor,
            baseCy - discRadius,
            sheenX + discRadius * widthFactor,
            baseCy + discRadius
          );
          grad.addColorStop(0, "rgba(255, 240, 212, 0)");
          grad.addColorStop(0.5, `rgba(255, 240, 212, ${sheenAlpha})`);
          grad.addColorStop(1, "rgba(255, 240, 212, 0)");
          ctx.fillStyle = grad;
          ctx.fillRect(
            baseCx - discRadius,
            baseCy - discRadius,
            discRadius * 2,
            discRadius * 2
          );
          ctx.restore();
        };

        drawSheenPass(sheenPrimary, 0.3, 0.52);
        drawSheenPass(sheenSecondary, 0.18, 0.36);

        // Delicate gold-leaf proofing curves connecting photo & medallion (Stage 02)
        drawProofGuides(
          ctx,
          baseCx,
          baseCy,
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
          <FallbackPlate
            src="/urushi/kiri-hero-fallback.png"
            alt={t("lead")}
            fetchPriority="high"
          />
          <StageCanvas ref={canvasRef} aria-hidden="true" />
          <MobileVisualFade aria-hidden="true" />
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
