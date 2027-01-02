import type { MetalKey } from "@/components/context/MetalPreferenceContext";

export type CraftStepKey = "engrave" | "cut" | "polish";
export type KeepsakeSlug = "collar-tags" | "keychains" | "necklaces" | "bracelets";

export interface CraftStepSpec {
  key: CraftStepKey;
  num: string;
  /** Target scroll progress [0..1] when clicking this craft step */
  targetProgress: number;
  /** Start and end of this step inside the craft intro phase [0..0.58] */
  range: readonly [number, number];
}

export const CRAFT_STEPS: readonly CraftStepSpec[] = [
  { key: "engrave", num: "01", targetProgress: 0.08, range: [0, 0.24] },
  { key: "cut", num: "02", targetProgress: 0.34, range: [0.24, 0.42] },
  { key: "polish", num: "03", targetProgress: 0.52, range: [0.42, 0.58] },
] as const;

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
  /** Normalized resting position [xPct, yPct] inside the desktop gallery stage after forking */
  restDesktop: readonly [number, number];
  /** Normalized curved Bézier control point [cxPct, cyPct] during the fork from stage center */
  curveCtrlDesktop: readonly [number, number];
  /** Optical focus target [xPct, yPct] on desktop when zoomed so engraving reads unobstructed */
  focusDesktop: readonly [number, number];
  /** Normalized resting position [xPct, yPct] on mobile portrait (< 720px) */
  restMobile: readonly [number, number];
  /** Optical focus target [xPct, yPct] on mobile portrait when zoomed */
  focusMobile: readonly [number, number];
  /** Resting width as fraction of stage min-dimension on desktop */
  restWidthDesktop: number;
  /** Resting width as fraction of stage width on mobile */
  restWidthMobile: number;
  /** Smooth zoom multiplier when selected (within 1.5x-1.8x range) */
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
    restDesktop: [21, 39],
    curveCtrlDesktop: [34, 25],
    focusDesktop: [50, 47],
    restMobile: [27, 32],
    focusMobile: [50, 39],
    restWidthDesktop: 0.275,
    restWidthMobile: 0.36,
    zoomScale: 1.66,
    pinPos: [14, 22],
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
    restDesktop: [38, 50],
    curveCtrlDesktop: [44, 30],
    focusDesktop: [51, 47],
    restMobile: [73, 32],
    focusMobile: [50, 39],
    restWidthDesktop: 0.215,
    restWidthMobile: 0.29,
    zoomScale: 1.62,
    pinPos: [16, 74],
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
    restDesktop: [56, 35],
    curveCtrlDesktop: [54, 22],
    focusDesktop: [52, 43],
    restMobile: [28, 50],
    focusMobile: [50, 39],
    restWidthDesktop: 0.245,
    restWidthMobile: 0.34,
    zoomScale: 1.64,
    pinPos: [82, 68],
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
    restDesktop: [68, 60],
    curveCtrlDesktop: [61, 42],
    focusDesktop: [54, 49],
    restMobile: [72, 50],
    focusMobile: [50, 40],
    restWidthDesktop: 0.34,
    restWidthMobile: 0.42,
    zoomScale: 1.62,
    pinPos: [68, 22],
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
