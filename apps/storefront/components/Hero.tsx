"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import styled from "@emotion/styled";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { useCart } from "@/components/hooks/useCart";
import { ArrowDownIcon, ArrowRightIcon } from "@/components/ui/Icons";
import { salon } from "./salonTokens";

type StageKey = "photo" | "proof" | "engraving" | "heirloom";
type MetalKey = "steel" | "brass";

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

// Sticky scroll runway driving continuous 60fps canvas interpolation across a
// generous, unhurried horological scrub on both desktop and mobile.
const HeroRunway = styled.section`
  position: relative;
  height: calc(clamp(600px, calc(100svh - 56px), 980px) + 1800px);
  background: ${salon.bg};

  ${mobile} {
    height: calc(max(calc(100svh - 56px), 620px) + 1000px);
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
    min-height: 540px;
    max-height: 920px;
    justify-content: flex-start;
  }

  @media (prefers-reduced-motion: reduce) {
    position: relative;
    top: 0;
    height: auto;
    min-height: 0;
    max-height: none;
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
    position: relative;
    inset: auto;
    width: 100%;
    flex: 1 1 auto;
    min-height: 270px;
    max-height: 490px;

    @media (max-height: 700px) {
      min-height: 210px;
    }

    &::after {
      content: "";
      position: absolute;
      inset: auto 0 0 0;
      height: 72px;
      pointer-events: none;
      background: linear-gradient(
        180deg,
        rgba(15, 16, 18, 0) 0%,
        rgba(15, 16, 18, 0.56) 100%
      );
    }
  }

  @media (prefers-reduced-motion: reduce) {
    ${mobile} {
      flex: 0 0 auto;
      height: clamp(360px, 52svh, 460px);
    }
  }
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

// Soft lower-edge shadow scrim ensuring AAA contrast beneath headline and dock.
const BottomScrim = styled.div`
  position: absolute;
  inset: 0 0 40px 0;
  pointer-events: none;
  background: linear-gradient(
    180deg,
    rgba(15, 16, 18, 0.14) 0%,
    rgba(15, 16, 18, 0) 24%,
    rgba(15, 16, 18, 0.12) 56%,
    rgba(15, 16, 18, 0.84) 86%,
    rgba(15, 16, 18, 0.96) 100%
  );

  ${mobile} {
    display: none;
  }
`;

const ChapterRail = styled.div`
  position: absolute;
  right: 28px;
  top: 44%;
  transform: translateY(-50%);
  z-index: 6;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 50px;
  padding-right: 20px;

  &::before {
    content: "";
    position: absolute;
    right: 5px;
    top: 10px;
    bottom: 10px;
    width: 1px;
    background: rgba(242, 240, 236, 0.18);
  }

  ${tablet} {
    right: 16px;
    gap: 34px;
  }

  ${mobile} {
    position: relative;
    right: auto;
    top: auto;
    transform: none;
    flex-shrink: 0;
    flex-direction: row;
    justify-content: space-between;
    align-items: center;
    padding: 8px 14px;
    gap: 6px;
    border-top: 1px solid ${salon.line};
    border-bottom: 1px solid ${salon.line};
    background: ${salon.bgElevated};

    &::before {
      display: none;
    }
  }
`;

const ChapterProgress = styled.span`
  position: absolute;
  right: 5px;
  top: 10px;
  bottom: 10px;
  width: 1px;
  background: ${salon.accent};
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
  transition: color 0.2s ease;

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
        ? `radial-gradient(circle, ${salon.accent} 0 2px, #0f1012 2.4px 100%)`
        : "rgba(242, 240, 236, 0.34)"};
    transition: background 0.2s ease, border-color 0.2s ease;
  }

  ${mobile} {
    align-items: center;
    text-align: center;
    flex: 1;
    padding: 2px 0;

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
    font-size: 0.7rem;
  }
`;

const LowerOverlay = styled.div`
  position: relative;
  z-index: 5;
  width: 100%;
  padding: 0 28px 20px;
  display: grid;
  grid-template-columns: minmax(368px, 27.6vw) auto minmax(112px, 1fr);
  align-items: end;
  gap: 24px;

  & > * {
    min-width: 0;
  }

  ${tablet} {
    grid-template-columns: minmax(0, 1fr);
    gap: 16px;
    padding: 0 20px 20px;
  }

  ${mobile} {
    flex-shrink: 0;
    gap: 10px;
    padding: 12px 16px 14px;
    background: ${salon.bg};

    @media (max-height: 700px) {
      gap: 8px;
      padding: 10px 16px 48px;
    }
  }
`;

const Headline = styled.h1`
  font-family: ${salon.serif};
  font-weight: 400;
  font-size: clamp(2.15rem, 3.25vw, 2.95rem);
  line-height: 1.04;
  letter-spacing: -0.02em;
  color: ${salon.ink};
  text-shadow: 0 2px 24px rgba(0, 0, 0, 0.55);

  ${mobile} {
    font-size: clamp(1.78rem, 7.6vw, 2.2rem);
    line-height: 1.05;
    text-shadow: none;
  }
`;

const CommissionDock = styled.div`
  justify-self: start;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  width: fit-content;
  max-width: 100%;
  min-width: 0;

  ${mobile} {
    width: 100%;
    align-items: stretch;
  }
`;

const KeepsakeRow = styled.div`
  position: relative;
  z-index: 2;
  display: inline-flex;
  align-items: stretch;
  max-width: 100%;
  background: rgba(20, 22, 26, 0.92);
  backdrop-filter: blur(16px);
  border: 1px solid ${salon.lineStrong};
  border-bottom: 0;
  border-radius: 10px 10px 0 0;
  overflow: hidden;

  ${mobile} {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    width: 100%;
  }
`;

const KeepsakeTab = styled("button", {
  shouldForwardProp: (prop) => prop !== "$active",
})<{ $active: boolean }>`
  flex: 0 0 auto;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  padding: 8px 13px;
  background: ${(p) => (p.$active ? "rgba(242, 240, 236, 0.1)" : "transparent")};
  border: 0;
  border-right: 1px solid ${salon.line};
  color: ${(p) => (p.$active ? salon.ink : salon.inkSoft)};
  font-family: ${salon.sans};
  font-size: 0.78rem;
  font-weight: ${(p) => (p.$active ? 600 : 400)};
  cursor: pointer;
  white-space: nowrap;
  transition: color 0.15s ease, background 0.15s ease;

  &:last-of-type {
    border-right: 0;
  }

  &:hover {
    color: ${salon.ink};
    background: rgba(242, 240, 236, 0.06);
  }

  &:focus-visible {
    outline: 2px solid ${salon.accent};
    outline-offset: -2px;
  }

  ${mobile} {
    padding: 7px 10px;
    border-right: 0;
    border-bottom: 1px solid ${salon.line};

    &:nth-of-type(odd) {
      border-right: 1px solid ${salon.line};
    }

    &:nth-of-type(n + 3) {
      border-bottom: 0;
    }
  }
`;

const TabPrice = styled.span`
  font-family: ${salon.mono};
  font-size: 0.74rem;
  color: ${salon.inkSoft};
  font-variant-numeric: tabular-nums;
`;

const DockControls = styled.div`
  position: relative;
  z-index: 1;
  display: flex;
  align-items: center;
  flex-wrap: nowrap;
  gap: 10px;
  padding: 9px 11px;
  background: rgba(20, 22, 26, 0.94);
  backdrop-filter: blur(16px);
  border: 1px solid ${salon.lineStrong};
  border-radius: 0 10px 10px 10px;
  box-shadow: ${salon.shadow};

  ${tablet} {
    flex-wrap: wrap;
  }

  ${mobile} {
    border-radius: 0 0 10px 10px;
    width: 100%;
    gap: 7px;
    padding: 8px 9px;
  }
`;

const SegmentedGroup = styled.div`
  display: inline-flex;
  align-items: center;
  background: rgba(10, 11, 13, 0.78);
  border: 1px solid ${salon.line};
  border-radius: 999px;
  padding: 2px;
  flex-shrink: 0;

  ${mobile} {
    width: 100%;
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
`;

const SegBtn = styled("button", {
  shouldForwardProp: (prop) => prop !== "$active",
})<{ $active: boolean }>`
  border: 0;
  border-radius: 999px;
  padding: 6px 11px;
  background: ${(p) => (p.$active ? "rgba(242, 240, 236, 0.13)" : "transparent")};
  color: ${(p) => (p.$active ? salon.ink : salon.inkSoft)};
  font-family: ${salon.sans};
  font-size: 0.76rem;
  font-weight: ${(p) => (p.$active ? 600 : 400)};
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

  ${mobile} {
    padding: 5px 8px;
    font-size: 0.74rem;
    text-align: center;
  }
`;

const UploadCta = styled(Link)`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  padding: 8px 16px;
  border: 0;
  border-radius: 999px;
  background: ${salon.accent};
  color: ${salon.accentInk};
  font-family: ${salon.sans};
  font-size: 0.81rem;
  font-weight: 600;
  letter-spacing: 0.01em;
  text-decoration: none;
  cursor: pointer;
  white-space: nowrap;
  flex-shrink: 0;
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

  ${mobile} {
    width: 100%;
    padding: 10px 16px;
  }
`;

const ScrollHint = styled("a", {
  shouldForwardProp: (prop) => prop !== "$dim",
})<{ $dim: boolean }>`
  justify-self: end;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding-bottom: 6px;
  font-family: ${salon.sans};
  font-size: 0.78rem;
  color: ${salon.inkSoft};
  opacity: ${(p) => (p.$dim ? 0.35 : 0.9)};
  white-space: nowrap;
  transition: opacity 0.25s ease, color 0.15s ease;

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
  background: ${salon.bg};
  border-top: 1px solid ${salon.line};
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
    height: 36px;
    padding: 0 16px;

    @media (max-height: 700px) {
      display: none;
    }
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
 * Draws the calibrated champagne proofing geometry around the medallion during
 * Stage 02 (Studio Proof), animating smoothly along continuous stroke progress.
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
  ctx.strokeStyle = "rgba(218, 200, 162, 0.78)";
  ctx.lineWidth = Math.max(1, radius * 0.006);
  ctx.lineCap = "round";

  // Outer precision arc segment sweeping cleanly around the right perimeter
  const startA = -Math.PI * 0.62;
  const endA = startA + Math.PI * 1.18 * drawRatio;
  ctx.beginPath();
  ctx.arc(cx, cy, radius * 1.12, startA, endA);
  ctx.stroke();

  // Secondary inner calibration ring around portrait center
  ctx.strokeStyle = "rgba(218, 200, 162, 0.44)";
  ctx.beginPath();
  ctx.arc(cx + radius * 0.05, cy - radius * 0.02, radius * 0.76, -Math.PI * 0.4, -Math.PI * 0.4 + Math.PI * 1.35 * drawRatio);
  ctx.stroke();

  // Diagonal portrait calibration axis & nose-to-photo reference ray
  const axisLen = radius * 1.24 * drawRatio;
  ctx.strokeStyle = "rgba(218, 200, 162, 0.62)";
  ctx.beginPath();
  ctx.moveTo(cx + radius * 0.18, cy - axisLen);
  ctx.lineTo(cx - radius * 0.06, cy + axisLen * 0.92);
  ctx.stroke();

  // Horizontal angled caliper ray toward source photograph
  ctx.beginPath();
  ctx.moveTo(cx - radius * 0.14, cy + radius * 0.06);
  ctx.lineTo(cx + radius * 1.32 * drawRatio, cy - radius * 0.34 * drawRatio);
  ctx.stroke();

  // Upper & lower precision leader brackets
  if (drawRatio > 0.45) {
    const bAlpha = smoothstep(0.45, 1, drawRatio) * alpha;
    ctx.globalAlpha = bAlpha;
    ctx.strokeStyle = "rgba(218, 200, 162, 0.72)";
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

  ctx.restore();
}

export function Hero() {
  const t = useTranslations("hero");
  const { designMode, setDesignMode } = useCart();

  const [selectedSlug, setSelectedSlug] = useState<string>("collar-tags");
  const [selectedMetal, setSelectedMetal] = useState<MetalKey>("steel");
  const [activeStage, setActiveStage] = useState<StageKey>("proof");
  const [canvasReady, setCanvasReady] = useState(false);

  const runwayRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const progressBarRef = useRef<HTMLSpanElement>(null);

  // Refs shared with the demand-driven 60fps canvas loop (zero React re-renders per frame).
  const targetPRef = useRef<number>(0.34); // Opens directly on Stage 02 Studio Proof
  const currentPRef = useRef<number>(0.34);
  const manualOverrideRef = useRef<number | null>(null);
  const manualScrollYRef = useRef<number>(0);
  const metalRef = useRef<MetalKey>("steel");
  const wakeLoopRef = useRef<() => void>(() => {});
  const imgsRef = useRef<{
    base: HTMLImageElement | null;
    blank: HTMLImageElement | null;
    brass: HTMLImageElement | null;
    steel: HTMLImageElement | null;
  }>({ base: null, blank: null, brass: null, steel: null });

  useEffect(() => {
    metalRef.current = selectedMetal;
    wakeLoopRef.current();
  }, [selectedMetal]);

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

      // Release manual chapter click override only after deliberate scroll movement.
      if (
        manualOverrideRef.current !== null &&
        Math.abs(window.scrollY - manualScrollYRef.current) > 36
      ) {
        manualOverrideRef.current = null;
      }

      if (manualOverrideRef.current !== null) return;

      const s = clamp01(scrolled / totalTravel);
      // Authored 3-beat scroll curve across the longer runway:
      // 0.00 -> 0.44: Stage 02 Proof (0.34) -> Stage 03 Engraving (0.67)
      // 0.44 -> 0.90: Stage 03 Engraving (0.67) -> Stage 04 Twin Heirlooms (1.00)
      // 0.90 -> 1.00: Brief settling dwell at Twin Heirlooms before unpinning.
      const nextP =
        s <= 0.44
          ? 0.34 + (s / 0.44) * 0.33
          : s <= 0.9
            ? 0.67 + ((s - 0.44) / 0.46) * 0.33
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

  // Preload & decode all 4 studio layers, synchronously paint the initial frame
  // before revealing the canvas, and run a demand-driven 60fps loop with
  // zero blank-frame flashes on first load or resize.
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

    function drawMedallionWithShadow(
      c: CanvasRenderingContext2D,
      img: HTMLImageElement,
      cx: number,
      cy: number,
      drawSize: number,
      rotRad: number,
      shadowOpacity: number
    ) {
      c.save();
      c.translate(cx, cy);
      // Soft realistic velvet contact shadow directly under the solid metal disc
      const discR = drawSize * 0.365;
      const shGrad = c.createRadialGradient(
        discR * 0.08,
        discR * 0.16,
        discR * 0.52,
        discR * 0.08,
        discR * 0.16,
        discR * 1.24
      );
      shGrad.addColorStop(0, `rgba(0, 0, 0, ${0.72 * shadowOpacity})`);
      shGrad.addColorStop(0.7, `rgba(0, 0, 0, ${0.34 * shadowOpacity})`);
      shGrad.addColorStop(1, "rgba(0, 0, 0, 0)");
      c.fillStyle = shGrad;
      c.beginPath();
      c.arc(discR * 0.08, discR * 0.16, discR * 1.24, 0, Math.PI * 2);
      c.fill();

      c.rotate(rotRad);
      // Compensate for the medallion PNG's normalized circle center (0.50, 0.547)
      c.drawImage(img, -drawSize * 0.5, -drawSize * 0.547, drawSize, drawSize);
      c.restore();
    }

    function paintCurrentFrame(): boolean {
      if (!canvas || !ctx || !layersLoaded) return false;
      syncCanvasSize();
      const { base, blank, brass, steel } = imgsRef.current;
      if (!base || !blank || !brass || !steel) return false;

      const target = targetPRef.current;
      let animating = false;
      if (reduced) {
        currentPRef.current = target;
      } else {
        const delta = target - currentPRef.current;
        if (Math.abs(delta) < 0.0004) {
          currentPRef.current = target;
        } else {
          currentPRef.current += delta * 0.085;
          animating = true;
        }
      }

      const p = currentPRef.current;
      if (progressBarRef.current) {
        progressBarRef.current.style.setProperty("--p", p.toFixed(4));
      }

      // Update active stage pill only when crossing stage boundaries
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
      ctx.clearRect(0, 0, cw, ch);

      // Compute object-fit: cover rect for the 1344x756 obsidian velvet tray base
      const imgAspect = base.naturalWidth / base.naturalHeight;
      const canvasAspect = cw / ch;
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

      // Gentle horology camera push-in as the visitor scrolls deeper (1.0 -> 1.04)
      const zoom = 1 + smoothstep(0.34, 1.0, p) * 0.04;
      ctx.save();
      ctx.translate(cw * 0.5, ch * 0.5);
      ctx.scale(zoom, zoom);
      ctx.translate(-cw * 0.5, -ch * 0.5);

      ctx.drawImage(base, ox, oy, coverW, coverH);

      // Exact medallion center & size registered to the velvet tray beside the photo
      const baseCx = ox + coverW * 0.436;
      const baseCy = oy + coverH * 0.445;
      const drawSize = coverH * 0.745;
      const discRadius = drawSize * 0.365;

      // Transition curves across all 4 stages (zero ghosting):
      // 0.00 -> 0.34: Blank disc -> directional diagonal sweep revealing split Brass/Steel + proof lines
      // 0.34 -> 0.67: Proof lines retract, diagonal raking spotlight sweeps into full single solid finish
      // 0.67 -> 1.00: Steel & Brass medallions physically glide smoothly apart on the velvet tray!
      const etchReveal = smoothstep(0.02, 0.33, p);
      const proofLinesDraw = smoothstep(0.08, 0.34, p);
      const proofLinesFade = 1 - smoothstep(0.38, 0.58, p);
      const splitResolve = smoothstep(0.38, 0.66, p);
      const twinSplit = smoothstep(0.68, 0.98, p);

      const primaryMetal = metalRef.current;

      if (twinSplit > 0.005) {
        // STAGE 03 -> 04: Separate physical rigid-body glide of both finished medallions
        const leftDx = -discRadius * 0.72 * twinSplit;
        const leftDy = -discRadius * 0.06 * twinSplit;
        const rightDx = discRadius * 0.66 * twinSplit;
        const rightDy = discRadius * 0.1 * twinSplit;

        // Draw left-gliding stainless steel medallion first, then golden brass slightly overlapping in front
        drawMedallionWithShadow(
          ctx,
          steel,
          baseCx + leftDx,
          baseCy + leftDy,
          drawSize * (1 - 0.06 * twinSplit),
          -0.075 * twinSplit,
          0.95
        );
        drawMedallionWithShadow(
          ctx,
          brass,
          baseCx + rightDx,
          baseCy + rightDy,
          drawSize * (1 - 0.06 * twinSplit),
          0.055 * twinSplit,
          1.0
        );
      } else {
        // STAGE 01 -> 02 -> 03: Pixel-registered locked medallion on velvet
        // 1) Base unengraved blank disc (visible when etchReveal < 1)
        drawMedallionWithShadow(ctx, blank, baseCx, baseCy, drawSize, 0, 1.0);

        if (etchReveal > 0.004) {
          // 2) Directional tilted laser/caliper wipe revealing engraved likeness over blank
          const sweepX = baseCx - discRadius * 1.4 + discRadius * 2.8 * etchReveal;

          ctx.save();
          ctx.beginPath();
          ctx.moveTo(baseCx - drawSize, baseCy - drawSize);
          ctx.lineTo(sweepX + discRadius * 0.24, baseCy - drawSize);
          ctx.lineTo(sweepX - discRadius * 0.24, baseCy + drawSize);
          ctx.lineTo(baseCx - drawSize, baseCy + drawSize);
          ctx.closePath();
          ctx.clip();

          // Left half Golden Brass, right half Stainless Steel during Stage 02 Studio Proof;
          // sweeps smoothly into full selected metal by Stage 03!
          const splitX =
            primaryMetal === "brass"
              ? baseCx + discRadius * 1.45 * splitResolve
              : baseCx - discRadius * 1.45 * splitResolve;

          // Draw left side (Brass)
          ctx.save();
          ctx.beginPath();
          ctx.moveTo(baseCx - drawSize, baseCy - drawSize);
          ctx.lineTo(splitX + discRadius * 0.22, baseCy - drawSize);
          ctx.lineTo(splitX - discRadius * 0.22, baseCy + drawSize);
          ctx.lineTo(baseCx - drawSize, baseCy + drawSize);
          ctx.closePath();
          ctx.clip();
          ctx.drawImage(
            brass,
            baseCx - drawSize * 0.5,
            baseCy - drawSize * 0.547,
            drawSize,
            drawSize
          );
          ctx.restore();

          // Draw right side (Stainless Steel)
          ctx.save();
          ctx.beginPath();
          ctx.moveTo(splitX + discRadius * 0.22, baseCy - drawSize);
          ctx.lineTo(baseCx + drawSize, baseCy - drawSize);
          ctx.lineTo(baseCx + drawSize, baseCy + drawSize);
          ctx.lineTo(splitX - discRadius * 0.22, baseCy + drawSize);
          ctx.closePath();
          ctx.clip();
          ctx.drawImage(
            steel,
            baseCx - drawSize * 0.5,
            baseCy - drawSize * 0.547,
            drawSize,
            drawSize
          );
          ctx.restore();

          // Subtle luminous champagne scan beam during active 01 -> 02 sweep
          if (etchReveal > 0.02 && etchReveal < 0.98) {
            const beamAlpha = Math.sin(etchReveal * Math.PI) * 0.65;
            ctx.save();
            ctx.strokeStyle = `rgba(224, 206, 168, ${beamAlpha})`;
            ctx.lineWidth = Math.max(1.5, discRadius * 0.012);
            ctx.beginPath();
            ctx.moveTo(sweepX + discRadius * 0.24, baseCy - discRadius * 1.05);
            ctx.lineTo(sweepX - discRadius * 0.24, baseCy + discRadius * 1.05);
            ctx.stroke();
            ctx.restore();
          }

          ctx.restore();
        }

        // Subtle raking studio spotlight sweep across the disc during 02 -> 03 transition
        if (splitResolve > 0.01 && splitResolve < 0.99) {
          const sheenAlpha = Math.sin(splitResolve * Math.PI) * 0.28;
          const sheenX = baseCx - discRadius * 1.3 + discRadius * 2.6 * splitResolve;
          ctx.save();
          ctx.beginPath();
          ctx.arc(baseCx, baseCy, discRadius * 0.98, 0, Math.PI * 2);
          ctx.clip();
          const grad = ctx.createLinearGradient(
            sheenX - discRadius * 0.55,
            baseCy - discRadius,
            sheenX + discRadius * 0.55,
            baseCy + discRadius
          );
          grad.addColorStop(0, "rgba(255, 245, 224, 0)");
          grad.addColorStop(0.5, `rgba(255, 245, 224, ${sheenAlpha})`);
          grad.addColorStop(1, "rgba(255, 245, 224, 0)");
          ctx.fillStyle = grad;
          ctx.fillRect(
            baseCx - discRadius,
            baseCy - discRadius,
            discRadius * 2,
            discRadius * 2
          );
          ctx.restore();
        }

        // Animated calibrated champagne proofing guides (Stage 02)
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
      // Paint immediately in the same tick as canvas dimension resize so the
      // buffer is never cleared transparent between animation frames.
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
      loadDecoded("/salon/velvet-tray-base.jpg"),
      loadDecoded("/salon/medallion-blank.png"),
      loadDecoded("/salon/medallion-brass.png"),
      loadDecoded("/salon/medallion-steel.png"),
    ])
      .then(([base, blank, brass, steel]) => {
        if (cancelled) return;
        imgsRef.current = { base, blank, brass, steel };
        layersLoaded = true;
        // Synchronously paint the first frame BEFORE revealing the canvas so
        // the swap from FallbackPlate to StageCanvas is pixel-identical.
        const stillAnimating = paintCurrentFrame();
        setCanvasReady(true);
        if (stillAnimating) {
          wakeLoop();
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
    manualScrollYRef.current = typeof window !== "undefined" ? window.scrollY : 0;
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
      const buttons = tablist?.querySelectorAll<HTMLButtonElement>('[role="tab"]');
      buttons?.[nextIndex]?.focus();
    },
    [handleStageSelect]
  );

  const metalLabel =
    selectedMetal === "steel" ? "Stainless steel" : "Golden brass";
  const commissionHref = `/shop/${selectedSlug}?metal=${encodeURIComponent(metalLabel)}#upload`;

  return (
    <HeroRunway ref={runwayRef} aria-label={t("eyebrow")}>
      <StickyStage ref={stageRef}>
        <VisualLayer>
          <FallbackPlate
            src="/salon/seq-02-proof.jpg"
            alt={t("lead")}
            fetchPriority="high"
            decoding="sync"
          />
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
                  {t(`stages.${stage.key}.num`)}
                </ChapterNum>
                <ChapterLabel $active={isActive}>
                  {t(`stages.${stage.key}.label`)}
                </ChapterLabel>
              </ChapterBtn>
            );
          })}
        </ChapterRail>

        <LowerOverlay>
          <Headline>
            {t("titleLine1")}
            <br />
            {t("titleLine2")}
          </Headline>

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
                    <TabPrice>${item.price}</TabPrice>
                  </KeepsakeTab>
                );
              })}
            </KeepsakeRow>

            <DockControls>
              <SegmentedGroup role="group" aria-label={t("dock.metalAria")}>
                <SegBtn
                  type="button"
                  $active={selectedMetal === "steel"}
                  aria-pressed={selectedMetal === "steel"}
                  onClick={() => setSelectedMetal("steel")}
                >
                  {t("dock.steel")}
                </SegBtn>
                <SegBtn
                  type="button"
                  $active={selectedMetal === "brass"}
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
                  aria-pressed={designMode === "preview"}
                  onClick={() => setDesignMode("preview")}
                >
                  {t("dock.designWithUs")}
                </SegBtn>
                <SegBtn
                  type="button"
                  $active={designMode === "skip"}
                  aria-pressed={designMode === "skip"}
                  onClick={() => setDesignMode("skip")}
                >
                  {t("dock.leaveItToUs")}
                </SegBtn>
              </SegmentedGroup>

              <UploadCta
                href={commissionHref}
                onClick={() => setDesignMode(designMode)}
              >
                <span>{t("ctaPrimary")}</span>
                <ArrowRightIcon size={14} />
              </UploadCta>
            </DockControls>
          </CommissionDock>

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
