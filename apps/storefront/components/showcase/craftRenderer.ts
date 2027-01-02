import type { MetalKey } from "@/components/context/MetalPreferenceContext";
import { COLLAR_DISC_GEOMETRY, PHASE_BOUNDS } from "./showcaseData";

export interface CraftLoadedImages {
  blankSteel: HTMLImageElement;
  blankBrass: HTMLImageElement;
  frontSteel: HTMLImageElement;
  frontBrass: HTMLImageElement;
}

export interface CraftDrawParams {
  ctx: CanvasRenderingContext2D;
  scratch: HTMLCanvasElement;
  width: number;
  height: number;
  dpr: number;
  /** Scroll progress across the entire runway [0..1] */
  progress: number;
  /** Smooth metal blend: 0 = Stainless Steel, 1 = Golden Brass */
  metalBlend: number;
  /** Active target metal */
  metal: MetalKey;
  /** Decaying studio catchlight sweep triggered on metal switch [0..1] */
  metalGlint: number;
  /** Calm ambient phase (radians) for subtle pinpoint sweep during 01 Engrave */
  idleTime: number;
  reducedMotion: boolean;
  images: CraftLoadedImages;
}

export function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function smoothstep(edge0: number, edge1: number, x: number): number {
  if (edge1 === edge0) return x >= edge1 ? 1 : 0;
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

export function easeOutCubic(t: number): number {
  const c = clamp01(t);
  return 1 - Math.pow(1 - c, 3);
}

export function easeInOutCubic(t: number): number {
  const c = clamp01(t);
  return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2;
}

/** Shared macro disc pixel size so Craft Intro and Forking Piece 01 match identically */
export function computeMacroSize(stageWidth: number, stageHeight: number): number {
  const isCompact = stageWidth <= 720;
  if (isCompact) {
    return Math.min(stageWidth * 0.72, stageHeight * 0.46, 340);
  }
  return Math.min(stageWidth * 0.42, stageHeight * 0.62, 490);
}

/** Shared macro center position inside StickyStage */
export function computeMacroCenter(
  stageWidth: number,
  stageHeight: number
): { x: number; y: number } {
  const isCompact = stageWidth <= 720;
  return {
    x: stageWidth * 0.5,
    y: stageHeight * (isCompact ? 0.48 : 0.455),
  };
}

function drawBlendedImage(
  ctx: CanvasRenderingContext2D,
  steelImg: HTMLImageElement,
  brassImg: HTMLImageElement,
  metalBlend: number,
  x: number,
  y: number,
  size: number
) {
  if (metalBlend <= 0.005) {
    ctx.drawImage(steelImg, x, y, size, size);
  } else if (metalBlend >= 0.995) {
    ctx.drawImage(brassImg, x, y, size, size);
  } else {
    ctx.drawImage(steelImg, x, y, size, size);
    ctx.save();
    ctx.globalAlpha *= metalBlend;
    ctx.drawImage(brassImg, x, y, size, size);
    ctx.restore();
  }
}

/**
 * Draws subtle architectural atelier calibration hairlines behind the macro disc.
 */
function drawAtelierDatumHairlines(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  discR: number,
  alpha: number,
  dpr: number
) {
  if (alpha <= 0.005) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = "rgba(176, 141, 87, 0.24)";
  ctx.lineWidth = Math.max(1, 0.9 * dpr);

  const outerR = discR * 1.64;
  ctx.beginPath();
  ctx.arc(cx, cy, outerR, 0, Math.PI * 2);
  ctx.stroke();

  const tickIn = outerR - 6 * dpr;
  const tickOut = outerR + 6 * dpr;
  ctx.strokeStyle = "rgba(138, 109, 63, 0.34)";
  ctx.beginPath();
  ctx.moveTo(cx, cy - tickOut);
  ctx.lineTo(cx, cy - tickIn);
  ctx.moveTo(cx, cy + tickIn);
  ctx.lineTo(cx, cy + tickOut);
  ctx.moveTo(cx - tickOut, cy);
  ctx.lineTo(cx - tickIn, cy);
  ctx.moveTo(cx + tickIn, cy);
  ctx.lineTo(cx + tickOut, cy);
  ctx.stroke();

  ctx.strokeStyle = "rgba(176, 141, 87, 0.13)";
  ctx.beginPath();
  ctx.moveTo(cx - outerR - 64 * dpr, cy);
  ctx.lineTo(cx - outerR - 14 * dpr, cy);
  ctx.moveTo(cx + outerR + 14 * dpr, cy);
  ctx.lineTo(cx + outerR + 64 * dpr, cy);
  ctx.stroke();
  ctx.restore();
}

/**
 * Draws the concentric raw brushed solid-metal blank waste margin surrounding
 * the disc during 01 Engrave and softly dissolves it away as 02 Cut frees the silhouette.
 */
function drawWasteMargin(
  ctx: CanvasRenderingContext2D,
  scratch: HTMLCanvasElement,
  discCx: number,
  discCy: number,
  discR: number,
  metalBlend: number,
  dissolveT: number,
  dpr: number
) {
  const wasteAlpha = 1 - easeOutCubic(dissolveT);
  if (wasteAlpha <= 0.008) return;

  const sctx = scratch.getContext("2d");
  if (!sctx) return;

  const sw = scratch.width;
  const sh = scratch.height;
  sctx.clearRect(0, 0, sw, sh);

  // Gently expand the concentric waste margin ring outward as the cut frees the disc
  const expand = 1 + easeOutCubic(dissolveT) * 0.072;
  const outerR = discR * 1.24 * expand;
  const innerCutR = discR * 0.996;

  const mix = (
    s: readonly [number, number, number],
    b: readonly [number, number, number]
  ) =>
    `rgb(${Math.round(lerp(s[0], b[0], metalBlend))}, ${Math.round(
      lerp(s[1], b[1], metalBlend)
    )}, ${Math.round(lerp(s[2], b[2], metalBlend))})`;

  sctx.save();
  // Soft shadow beneath raw brushed metal blank disc
  sctx.shadowColor = `rgba(43, 38, 32, ${0.13 * wasteAlpha})`;
  sctx.shadowBlur = 22 * dpr;
  sctx.shadowOffsetX = 4 * dpr;
  sctx.shadowOffsetY = 10 * dpr;

  sctx.beginPath();
  sctx.arc(discCx, discCy, outerR, 0, Math.PI * 2);
  const grad = sctx.createLinearGradient(
    discCx - outerR,
    discCy - outerR,
    discCx + outerR,
    discCy + outerR
  );
  grad.addColorStop(0, mix([225, 224, 221], [231, 215, 174]));
  grad.addColorStop(0.38, mix([202, 202, 200], [213, 193, 146]));
  grad.addColorStop(0.72, mix([180, 181, 180], [189, 166, 114]));
  grad.addColorStop(1, mix([162, 163, 164], [166, 141, 88]));
  sctx.fillStyle = grad;
  sctx.fill();
  sctx.restore();

  // Vertical satin brush texture & crisp milled perimeter clipped to outer raw blank
  sctx.save();
  sctx.beginPath();
  sctx.arc(discCx, discCy, outerR, 0, Math.PI * 2);
  sctx.clip();

  const leftX = discCx - outerR;
  const topY = discCy - outerR;
  const span = outerR * 2;
  const streakStep = Math.max(2, Math.round(3 * dpr));
  for (let x = Math.floor(leftX); x < Math.ceil(leftX + span); x += streakStep) {
    const hash = Math.sin(x * 0.37) * 0.5 + 0.5;
    sctx.fillStyle =
      hash > 0.5
        ? `rgba(255, 252, 245, ${0.065 * hash})`
        : `rgba(43, 38, 32, ${0.045 * (1 - hash)})`;
    sctx.fillRect(x, topY, Math.max(1, dpr * 0.9), span);
  }

  // Subtle outer milled edge & delicate registration ticks at 45° diagonals
  sctx.strokeStyle =
    metalBlend > 0.5 ? "rgba(138, 109, 63, 0.38)" : "rgba(92, 96, 100, 0.34)";
  sctx.lineWidth = Math.max(1, 1.1 * dpr);
  sctx.beginPath();
  sctx.arc(discCx, discCy, outerR - 0.6 * dpr, 0, Math.PI * 2);
  sctx.stroke();

  const tickR1 = discR * 1.11 * expand;
  const tickR2 = discR * 1.17 * expand;
  sctx.strokeStyle =
    metalBlend > 0.5 ? "rgba(115, 89, 51, 0.34)" : "rgba(74, 78, 84, 0.3)";
  sctx.lineWidth = Math.max(0.8, 0.85 * dpr);
  for (const ang of [Math.PI * 0.25, Math.PI * 0.75, Math.PI * 1.25, Math.PI * 1.75]) {
    sctx.beginPath();
    sctx.moveTo(discCx + Math.cos(ang) * tickR1, discCy + Math.sin(ang) * tickR1);
    sctx.lineTo(discCx + Math.cos(ang) * tickR2, discCy + Math.sin(ang) * tickR2);
    sctx.stroke();
  }
  sctx.restore();

  // Punch out the inner circular disc so the waste ring surrounds the piece cleanly
  sctx.save();
  sctx.globalCompositeOperation = "destination-out";
  sctx.beginPath();
  sctx.arc(discCx, discCy, innerCutR, 0, Math.PI * 2);
  sctx.fill();
  sctx.restore();

  // Composite waste margin onto main canvas with soft dissolve opacity
  ctx.save();
  ctx.globalAlpha = wasteAlpha * 0.88;
  ctx.drawImage(scratch, 0, 0);
  ctx.restore();
}

/**
 * Renders the warm-gold laser pinpoint, horizontal scan hairline, subtle vertical
 * optical filament, and micro ember trail during 01 Engrave.
 */
function drawLaserPinpoint(
  ctx: CanvasRenderingContext2D,
  discCx: number,
  discCy: number,
  discR: number,
  scanY: number,
  pinX: number,
  sweepDir: number,
  intensity: number,
  dpr: number
) {
  if (intensity <= 0.01) return;

  const dy = scanY - discCy;
  const maxHalf = Math.sqrt(Math.max(0, discR * discR - dy * dy)) * 0.94;
  if (maxHalf <= 2) return;

  ctx.save();
  ctx.globalAlpha = intensity;

  // 1) Crisp hairline scan row rule across the disc
  const rowGrad = ctx.createLinearGradient(
    discCx - maxHalf,
    scanY,
    discCx + maxHalf,
    scanY
  );
  rowGrad.addColorStop(0, "rgba(176, 141, 87, 0)");
  rowGrad.addColorStop(0.18, "rgba(176, 141, 87, 0.34)");
  rowGrad.addColorStop(0.5, "rgba(212, 183, 134, 0.58)");
  rowGrad.addColorStop(0.82, "rgba(176, 141, 87, 0.34)");
  rowGrad.addColorStop(1, "rgba(176, 141, 87, 0)");
  ctx.strokeStyle = rowGrad;
  ctx.lineWidth = Math.max(1, 0.95 * dpr);
  ctx.beginPath();
  ctx.moveTo(discCx - maxHalf, scanY);
  ctx.lineTo(discCx + maxHalf, scanY);
  ctx.stroke();

  // 2) Short warm incandescent trail directly behind pinpoint sweep direction
  const trailLen = 22 * dpr;
  const trailEndX = pinX - sweepDir * trailLen;
  const trailGrad = ctx.createLinearGradient(pinX, scanY, trailEndX, scanY);
  trailGrad.addColorStop(0, "rgba(255, 244, 212, 0.88)");
  trailGrad.addColorStop(0.45, "rgba(212, 183, 134, 0.45)");
  trailGrad.addColorStop(1, "rgba(176, 141, 87, 0)");
  ctx.strokeStyle = trailGrad;
  ctx.lineWidth = Math.max(1.5, 2.0 * dpr);
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(pinX, scanY);
  ctx.lineTo(trailEndX, scanY);
  ctx.stroke();

  // 3) Whisper-thin vertical warm-gold optical beam descending from upper atelier head
  const beamTop = scanY - discR * 1.48;
  const beamGrad = ctx.createLinearGradient(pinX, scanY, pinX, beamTop);
  beamGrad.addColorStop(0, "rgba(232, 206, 152, 0.62)");
  beamGrad.addColorStop(0.28, "rgba(176, 141, 87, 0.22)");
  beamGrad.addColorStop(1, "rgba(176, 141, 87, 0)");
  ctx.strokeStyle = beamGrad;
  ctx.lineWidth = Math.max(1, 0.9 * dpr);
  ctx.beginPath();
  ctx.moveTo(pinX, scanY);
  ctx.lineTo(pinX, beamTop);
  ctx.stroke();

  // 4) Restrained precision golden pinpoint glow + white-gold core
  const outerGlow = ctx.createRadialGradient(
    pinX,
    scanY,
    0,
    pinX,
    scanY,
    18 * dpr
  );
  outerGlow.addColorStop(0, "rgba(255, 250, 234, 0.96)");
  outerGlow.addColorStop(0.2, "rgba(224, 194, 136, 0.72)");
  outerGlow.addColorStop(0.52, "rgba(176, 141, 87, 0.22)");
  outerGlow.addColorStop(1, "rgba(176, 141, 87, 0)");
  ctx.fillStyle = outerGlow;
  ctx.beginPath();
  ctx.arc(pinX, scanY, 18 * dpr, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#fffaf0";
  ctx.beginPath();
  ctx.arc(pinX, scanY, 2.0 * dpr, 0, Math.PI * 2);
  ctx.fill();

  const gap = 4.5 * dpr;
  const arm = 8.5 * dpr;
  ctx.strokeStyle = "rgba(138, 109, 63, 0.44)";
  ctx.lineWidth = Math.max(0.8, 0.75 * dpr);
  ctx.beginPath();
  ctx.moveTo(pinX - arm, scanY);
  ctx.lineTo(pinX - gap, scanY);
  ctx.moveTo(pinX + gap, scanY);
  ctx.lineTo(pinX + arm, scanY);
  ctx.moveTo(pinX, scanY - arm);
  ctx.lineTo(pinX, scanY - gap);
  ctx.moveTo(pinX, scanY + gap);
  ctx.lineTo(pinX, scanY + arm);
  ctx.stroke();

  ctx.restore();
}

/**
 * Draws the hairline perimeter cut trace around the disc silhouette during 02 Cut.
 */
function drawPerimeterCutTrace(
  ctx: CanvasRenderingContext2D,
  discCx: number,
  discCy: number,
  discR: number,
  cutT: number,
  dpr: number
) {
  const traceRatio = smoothstep(0.0, 0.72, cutT);
  const fadeOut = 1 - smoothstep(0.76, 1.0, cutT);
  if (traceRatio <= 0.004 || fadeOut <= 0.004) return;

  const startAngle = -Math.PI * 0.5;
  const endAngle = startAngle + Math.PI * 2 * traceRatio;
  const cutR = discR * 1.004;

  ctx.save();
  ctx.globalAlpha = fadeOut;

  ctx.strokeStyle = "rgba(176, 141, 87, 0.78)";
  ctx.lineWidth = Math.max(1.2, 1.35 * dpr);
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.arc(discCx, discCy, cutR, startAngle, endAngle);
  ctx.stroke();

  const tailSpan = Math.min(traceRatio * Math.PI * 2, 0.55);
  if (tailSpan > 0.02 && traceRatio < 0.995) {
    ctx.strokeStyle = "rgba(234, 210, 158, 0.92)";
    ctx.lineWidth = Math.max(1.6, 1.8 * dpr);
    ctx.beginPath();
    ctx.arc(discCx, discCy, cutR, endAngle - tailSpan, endAngle);
    ctx.stroke();
  }

  if (traceRatio < 0.995) {
    const tipX = discCx + Math.cos(endAngle) * cutR;
    const tipY = discCy + Math.sin(endAngle) * cutR;
    const tipGlow = ctx.createRadialGradient(
      tipX,
      tipY,
      0,
      tipX,
      tipY,
      15 * dpr
    );
    tipGlow.addColorStop(0, "rgba(255, 250, 232, 0.98)");
    tipGlow.addColorStop(0.24, "rgba(222, 190, 128, 0.78)");
    tipGlow.addColorStop(0.6, "rgba(176, 141, 87, 0.22)");
    tipGlow.addColorStop(1, "rgba(176, 141, 87, 0)");
    ctx.fillStyle = tipGlow;
    ctx.beginPath();
    ctx.arc(tipX, tipY, 15 * dpr, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#fffaf0";
    ctx.beginPath();
    ctx.arc(tipX, tipY, 1.9 * dpr, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

/**
 * Draws the slow diagonal satin-mirror studio sheen & delicate rim highlights
 * masked cleanly to the tag silhouette via `destination-in` so the underlying
 * Stainless Steel or Golden Brass color stays 100% pure.
 */
function drawPolishSheenAndRim(
  ctx: CanvasRenderingContext2D,
  scratch: HTMLCanvasElement,
  discCx: number,
  discCy: number,
  discR: number,
  imgLeft: number,
  imgTop: number,
  macroSize: number,
  polishT: number,
  metalBlend: number,
  metalGlint: number,
  dpr: number,
  silhouetteMask: HTMLImageElement
) {
  const sheenSweepT = clamp01(polishT);
  const sheenAlpha =
    Math.sin(sheenSweepT * Math.PI) * 0.48 + metalGlint * 0.36;
  const rimAlpha = smoothstep(0.16, 0.9, polishT);

  if (sheenAlpha > 0.008) {
    const sctx = scratch.getContext("2d");
    if (sctx) {
      sctx.clearRect(0, 0, scratch.width, scratch.height);

      // 1) Paint pure specular diagonal sheen ribbon FIRST onto transparent scratch
      const sweepPos =
        metalGlint > 0.1
          ? lerp(-1.3, 1.3, 1 - metalGlint)
          : lerp(-1.35, 1.35, easeInOutCubic(sheenSweepT));
      const bandCenterX = discCx + sweepPos * discR * 1.15;
      const bandCenterY = discCy + sweepPos * discR * 0.72;

      const dx = discR * 0.86;
      const dy = discR * 0.56;
      const grad = sctx.createLinearGradient(
        bandCenterX - dx,
        bandCenterY - dy,
        bandCenterX + dx,
        bandCenterY + dy
      );
      const rgb = metalBlend > 0.5 ? "255, 248, 224" : "255, 253, 249";
      grad.addColorStop(0, `rgba(${rgb}, 0)`);
      grad.addColorStop(0.36, `rgba(${rgb}, ${sheenAlpha * 0.42})`);
      grad.addColorStop(0.5, `rgba(${rgb}, ${sheenAlpha})`);
      grad.addColorStop(0.64, `rgba(${rgb}, ${sheenAlpha * 0.38})`);
      grad.addColorStop(1, `rgba(${rgb}, 0)`);

      sctx.fillStyle = grad;
      sctx.fillRect(imgLeft, imgTop, macroSize, macroSize);

      // 2) Mask ONLY the sheen alpha by the tag's alpha channel (zero color bleed!)
      sctx.save();
      sctx.globalCompositeOperation = "destination-in";
      sctx.drawImage(silhouetteMask, imgLeft, imgTop, macroSize, macroSize);
      sctx.restore();

      ctx.save();
      ctx.drawImage(scratch, 0, 0);
      ctx.restore();
    }
  }

  // Delicate specular rim highlights catching studio light at upper-left & lower-right
  if (rimAlpha > 0.01) {
    ctx.save();
    const rimR = discR * 0.992;
    const shift = (sheenSweepT - 0.5) * 0.32;
    const rimColor =
      metalBlend > 0.5
        ? `rgba(255, 244, 212, ${0.72 * rimAlpha})`
        : `rgba(255, 253, 250, ${0.78 * rimAlpha})`;

    ctx.strokeStyle = rimColor;
    ctx.lineWidth = Math.max(1.3, 1.65 * dpr);
    ctx.lineCap = "round";

    ctx.beginPath();
    ctx.arc(
      discCx,
      discCy,
      rimR,
      -Math.PI * 0.86 + shift,
      -Math.PI * 0.54 + shift
    );
    ctx.stroke();

    ctx.strokeStyle =
      metalBlend > 0.5
        ? `rgba(232, 206, 152, ${0.46 * rimAlpha})`
        : `rgba(244, 240, 234, ${0.52 * rimAlpha})`;
    ctx.lineWidth = Math.max(1, 1.25 * dpr);
    ctx.beginPath();
    ctx.arc(
      discCx,
      discCy,
      rimR,
      Math.PI * 0.14 + shift * 0.6,
      Math.PI * 0.42 + shift * 0.6
    );
    ctx.stroke();

    ctx.restore();
  }
}

/**
 * Paints one frame of the Craft Intro macro disc sequence (01 Engrave, 02 Cut, 03 Polish).
 */
export function renderCraftIntroFrame(params: CraftDrawParams): void {
  const {
    ctx,
    scratch,
    width,
    height,
    dpr,
    progress,
    metalBlend,
    metalGlint,
    idleTime,
    reducedMotion,
    images,
  } = params;

  ctx.clearRect(0, 0, width, height);

  // Fade canvas smoothly out during the handoff to the 4-piece DOM stage
  const handoffAlpha =
    1 - smoothstep(PHASE_BOUNDS.polishEnd, PHASE_BOUNDS.polishEnd + 0.04, progress);
  if (handoffAlpha <= 0.004) return;

  const cssW = width / dpr;
  const cssH = height / dpr;
  const macroSize = computeMacroSize(cssW, cssH) * dpr;
  const center = computeMacroCenter(cssW, cssH);
  const cx = center.x * dpr;
  const cy = center.y * dpr;

  const imgLeft = cx - macroSize * 0.5;
  const imgTop = cy - macroSize * 0.5;
  const discCx = imgLeft + macroSize * COLLAR_DISC_GEOMETRY.cx;
  const discCy = imgTop + macroSize * COLLAR_DISC_GEOMETRY.cy;
  const discR = macroSize * COLLAR_DISC_GEOMETRY.r;

  // Phase curves inside Craft Intro [0.00 .. 0.65]
  const engraveSpan = PHASE_BOUNDS.engraveEnd;
  const cutSpan = PHASE_BOUNDS.cutEnd - PHASE_BOUNDS.engraveEnd;
  const polishSpan = PHASE_BOUNDS.polishEnd - PHASE_BOUNDS.cutEnd;

  const engravePhase = clamp01(progress / engraveSpan);
  const engraveT = reducedMotion ? 1 : lerp(0.4, 1, easeOutCubic(engravePhase));
  const cutT = reducedMotion
    ? 1
    : clamp01((progress - PHASE_BOUNDS.engraveEnd) / cutSpan);
  const dissolveT = smoothstep(0.46, 1.0, cutT);
  const polishT = reducedMotion
    ? 1
    : clamp01((progress - PHASE_BOUNDS.cutEnd) / polishSpan);

  // Keep raw disc circular during 01 Engrave; reveal the freed eyelet + split ring smoothly
  // as the perimeter cut completes and the waste margin dissolves!
  const hardwareReveal = reducedMotion ? 1 : smoothstep(0.56, 0.96, cutT);

  ctx.save();
  ctx.globalAlpha = handoffAlpha;

  // 1) Quiet concentric atelier datum hairlines behind the disc
  drawAtelierDatumHairlines(ctx, discCx, discCy, discR, 0.85 * handoffAlpha, dpr);

  // 2) Soft warm studio contact shadow beneath the freed disc
  const contactAlpha = lerp(0.12, 0.24, dissolveT) + polishT * 0.04;
  ctx.save();
  const shGrad = ctx.createRadialGradient(
    discCx + discR * 0.04,
    discCy + discR * 0.12,
    discR * 0.32,
    discCx + discR * 0.04,
    discCy + discR * 0.12,
    discR * 1.18
  );
  shGrad.addColorStop(0, `rgba(43, 38, 32, ${contactAlpha})`);
  shGrad.addColorStop(0.65, `rgba(43, 38, 32, ${contactAlpha * 0.45})`);
  shGrad.addColorStop(1, "rgba(43, 38, 32, 0)");
  ctx.fillStyle = shGrad;
  ctx.beginPath();
  ctx.arc(
    discCx + discR * 0.04,
    discCy + discR * 0.12,
    discR * 1.18,
    0,
    Math.PI * 2
  );
  ctx.fill();
  ctx.restore();

  // 3) Surrounding concentric brushed raw waste margin (dissolves smoothly in 02 Cut)
  if (!reducedMotion && dissolveT < 0.995) {
    drawWasteMargin(
      ctx,
      scratch,
      discCx,
      discCy,
      discR,
      metalBlend,
      dissolveT,
      dpr
    );
  }

  // 4) Reveal top eyelet + split ring smoothly once cut frees the silhouette
  if (hardwareReveal > 0.01) {
    ctx.save();
    ctx.globalAlpha = handoffAlpha * hardwareReveal;
    ctx.beginPath();
    ctx.rect(imgLeft, imgTop, macroSize, discCy - discR * 0.85 - imgTop);
    ctx.clip();
    drawBlendedImage(
      ctx,
      images.frontSteel,
      images.frontBrass,
      metalBlend,
      imgLeft,
      imgTop,
      macroSize
    );
    ctx.restore();
  }

  // 5) Circular brushed disc body + progressive line-by-line portrait reveal
  const portraitTop = discCy - discR * 0.72;
  const portraitBottom = discCy + discR * 0.94;
  const scanY = lerp(portraitTop, portraitBottom, engraveT);

  ctx.save();
  if (hardwareReveal < 0.99) {
    // Strictly circular blank disc during 01 Engrave & early 02 Cut (no floating split ring yet)
    ctx.beginPath();
    ctx.arc(discCx, discCy, discR * 1.004, 0, Math.PI * 2);
    ctx.clip();
  }

  if (engraveT >= 0.998) {
    drawBlendedImage(
      ctx,
      images.frontSteel,
      images.frontBrass,
      metalBlend,
      imgLeft,
      imgTop,
      macroSize
    );
  } else {
    // Base brushed blank disc
    drawBlendedImage(
      ctx,
      images.blankSteel,
      images.blankBrass,
      metalBlend,
      imgLeft,
      imgTop,
      macroSize
    );

    // Whisper-faint studio blueprint preview below scanY
    ctx.save();
    ctx.beginPath();
    ctx.rect(imgLeft, scanY, macroSize, imgTop + macroSize - scanY);
    ctx.clip();
    ctx.globalAlpha = 0.085 * handoffAlpha;
    drawBlendedImage(
      ctx,
      images.frontSteel,
      images.frontBrass,
      metalBlend,
      imgLeft,
      imgTop,
      macroSize
    );
    ctx.restore();

    // Crisply engraved portrait above scanY
    ctx.save();
    ctx.beginPath();
    ctx.rect(imgLeft, imgTop, macroSize, Math.max(0, scanY - imgTop));
    ctx.clip();
    drawBlendedImage(
      ctx,
      images.frontSteel,
      images.frontBrass,
      metalBlend,
      imgLeft,
      imgTop,
      macroSize
    );
    ctx.restore();

    // Active warm-gold laser pinpoint tracing horizontally line-by-line
    const dyNorm = clamp01(Math.abs(scanY - discCy) / (discR * 0.96));
    const chordHalf =
      Math.sqrt(Math.max(0.05, 1 - dyNorm * dyNorm)) * discR * 0.68;
    const sweepArg = engravePhase * 64 + idleTime;
    const pinX = discCx + Math.sin(sweepArg) * chordHalf;
    const sweepDir = Math.cos(sweepArg) >= 0 ? 1 : -1;
    const laserIntensity = 1 - smoothstep(0.92, 1.0, engraveT);

    drawLaserPinpoint(
      ctx,
      discCx,
      discCy,
      discR,
      scanY,
      pinX,
      sweepDir,
      laserIntensity,
      dpr
    );
  }
  ctx.restore();

  // 6) 02 Cut hairline warm-gold perimeter trace
  if (!reducedMotion && cutT > 0.004 && cutT < 0.998) {
    drawPerimeterCutTrace(ctx, discCx, discCy, discR, cutT, dpr);
  }

  // 7) 03 Polish slow diagonal satin-mirror studio sheen & delicate rim highlights
  if (polishT > 0.004 || metalGlint > 0.02) {
    drawPolishSheenAndRim(
      ctx,
      scratch,
      discCx,
      discCy,
      discR,
      imgLeft,
      imgTop,
      macroSize,
      polishT,
      metalBlend,
      metalGlint,
      dpr,
      images.frontSteel
    );
  }

  ctx.restore();
}
