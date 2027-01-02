import type { MetalKey } from "@/components/context/MetalPreferenceContext";

export type CraftStepKey = "engrave" | "cut" | "polish";
export type KeepsakeSlug = "collar-tags" | "keychains" | "necklaces" | "bracelets";

export interface CraftStepSpec {
  key: CraftStepKey;
  num: string;
  /** Target scroll progress [0..1] when clicking this craft step */
  targetProgress: number;
  /** Start and end of this step inside the craft intro phase [0..0.65] */
  range: readonly [number, number];
}

/**
 * Scroll progress thresholds across the pinned runway [0..1]:
 * - 0.00 -> 0.22: 01 ENGRAVE
 * - 0.22 -> 0.48: 02 CUT (widened range so large wheel steps never blow past it)
 * - 0.48 -> 0.65: 03 POLISH
 * - 0.65 -> 0.82: Smooth settle + 3 companion pieces gently glide & fade in
 * - 0.82 -> 1.00: Interactive 4-piece finale
 */
export const PHASE_BOUNDS = {
  engraveEnd: 0.22,
  cutEnd: 0.48,
  polishEnd: 0.65,
  settleEnd: 0.82,
} as const;

export const CRAFT_STEPS: readonly CraftStepSpec[] = [
  { key: "engrave", num: "01", targetProgress: 0.08, range: [0, PHASE_BOUNDS.engraveEnd] },
  { key: "cut", num: "02", targetProgress: 0.35, range: [PHASE_BOUNDS.engraveEnd, PHASE_BOUNDS.cutEnd] },
  { key: "polish", num: "03", targetProgress: 0.57, range: [PHASE_BOUNDS.cutEnd, PHASE_BOUNDS.polishEnd] },
] as const;

/** Percentage bounds of the opaque metal silhouette inside each transparent PNG */
export interface HitBoxPct {
  left: number;
  top: number;
  width: number;
  height: number;
  radius?: string;
}

export interface ShowcaseKeepsake {
  slug: KeepsakeSlug;
  index: string;
  price: number;
  petName: string;
  /** Translation key inside `hero.keepsakes.<msgKey>` */
  msgKey: "collar" | "keychain" | "necklace" | "bracelet";
  hasReverse?: boolean;
  assets: Record<MetalKey, string>;
  reverseAssets?: Record<MetalKey, string>;
  /** Native aspect ratio (width / height) of the clean transparent PNG */
  aspect: number;
  /** Tight clickable hit-box matching only the actual opaque metal silhouette */
  hitBox: HitBoxPct;
  /** Normalized resting position [xPct, yPct] inside the desktop gallery stage (~65-75% fill) */
  restDesktop: readonly [number, number];
  /** Gentle entrance offset [dxPx, dyPx] for pieces 02-04 as they fade & glide in */
  entryOffsetDesktop: readonly [number, number];
  /** Optical center-focus target [xPct, yPct] on desktop when zoomed */
  focusDesktop: readonly [number, number];
  /** Normalized resting position [xPct, yPct] on mobile portrait (< 720px) */
  restMobile: readonly [number, number];
  /** Optical focus target [xPct, yPct] on mobile portrait when zoomed */
  focusMobile: readonly [number, number];
  /** Resting width as fraction of stage min-dimension on desktop */
  restWidthDesktop: number;
  /** Resting width as fraction of stage width on mobile */
  restWidthMobile: number;
  /** Deep zoom multiplier when selected (~1.8x-2.05x desktop) */
  zoomScale: number;
  /** Offset of whisper-quiet hairline pin relative to piece box [% left, % top] */
  pinPos: readonly [number, number];
  /** Direction the hairline pin stem leads ("left" | "right") */
  pinSide: "left" | "right";
}

export const SHOWCASE_KEEPSAKES: readonly ShowcaseKeepsake[] = [
  {
    slug: "collar-tags",
    index: "01",
    price: 49,
    petName: "Peanut",
    msgKey: "collar",
    hasReverse: true,
    assets: {
      steel: "/showcase/collar-steel.png",
      brass: "/showcase/collar-brass.png",
    },
    reverseAssets: {
      steel: "/showcase/collar-reverse-steel.png",
      brass: "/showcase/collar-reverse-brass.png",
    },
    aspect: 1,
    hitBox: { left: 17, top: 8, width: 66, height: 83, radius: "48%" },
    restDesktop: [20, 49],
    entryOffsetDesktop: [0, 0],
    focusDesktop: [50, 49],
    restMobile: [26, 34],
    focusMobile: [50, 41],
    restWidthDesktop: 0.39,
    restWidthMobile: 0.42,
    zoomScale: 1.96,
    pinPos: [14, 16],
    pinSide: "left",
  },
  {
    slug: "keychains",
    index: "02",
    price: 44,
    petName: "Luna",
    msgKey: "keychain",
    assets: {
      steel: "/showcase/keychain-steel.png",
      brass: "/showcase/keychain-brass.png",
    },
    aspect: 864 / 1152,
    hitBox: { left: 31, top: 7, width: 38, height: 86, radius: "18px" },
    restDesktop: [38.5, 53],
    entryOffsetDesktop: [-16, 26],
    focusDesktop: [51, 49],
    restMobile: [74, 35],
    focusMobile: [50, 41],
    restWidthDesktop: 0.32,
    restWidthMobile: 0.33,
    zoomScale: 1.95,
    pinPos: [22, 88],
    pinSide: "left",
  },
  {
    slug: "necklaces",
    index: "03",
    price: 69,
    petName: "Willow",
    msgKey: "necklace",
    assets: {
      steel: "/showcase/necklace-steel.png",
      brass: "/showcase/necklace-brass.png",
    },
    aspect: 864 / 1152,
    hitBox: { left: 24, top: 22, width: 52, height: 53, radius: "24px" },
    restDesktop: [54.5, 34],
    entryOffsetDesktop: [14, -22],
    focusDesktop: [51.5, 56],
    restMobile: [27, 63],
    focusMobile: [50, 44],
    restWidthDesktop: 0.35,
    restWidthMobile: 0.38,
    zoomScale: 1.96,
    pinPos: [88, 56],
    pinSide: "right",
  },
  {
    slug: "bracelets",
    index: "04",
    price: 59,
    petName: "Biscuit",
    msgKey: "bracelet",
    assets: {
      steel: "/showcase/bracelet-steel.png",
      brass: "/showcase/bracelet-brass.png",
    },
    aspect: 1152 / 864,
    hitBox: { left: 4, top: 34, width: 92, height: 32, radius: "20px" },
    restDesktop: [61, 66],
    entryOffsetDesktop: [26, 18],
    focusDesktop: [53.5, 49],
    restMobile: [72, 62],
    focusMobile: [50, 42],
    restWidthDesktop: 0.45,
    restWidthMobile: 0.48,
    zoomScale: 1.9,
    pinPos: [84, 77],
    pinSide: "right",
  },
] as const;

export const COLLAR_BLANK_ASSETS: Record<MetalKey, string> = {
  steel: "/showcase/collar-blank-steel.png",
  brass: "/showcase/collar-blank-brass.png",
};

/** Exact measured circular disc geometry inside the 1024x1024 collar tag renders */
export const COLLAR_DISC_GEOMETRY = {
  cx: 0.5,
  cy: 0.57324,
  r: 0.32715,
} as const;

export const SHOWCASE_RENDER_BY_SLUG: Record<string, Record<MetalKey, string>> =
  Object.fromEntries(SHOWCASE_KEEPSAKES.map((item) => [item.slug, item.assets]));
