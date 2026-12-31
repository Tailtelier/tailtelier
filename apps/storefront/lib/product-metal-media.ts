export type MetalKey = "steel" | "brass";

export type MetalMediaEntry = {
  src: string;
  objectPosition?: string;
};

/**
 * Curated real studio photographs per keepsake slug and metal finish
 * (`Stainless steel` vs `Golden brass`), keeping cards and the pinned
 * `#shop` showcase visually responsive when visitors switch metals.
 */
export const PRODUCT_METAL_MEDIA: Record<
  string,
  Record<MetalKey, MetalMediaEntry>
> = {
  "collar-tags": {
    steel: {
      src: "/collar-tags/zeke-contour-black-collar.jpg",
      objectPosition: "center 48%",
    },
    brass: {
      src: "/collar-tags/peanut-disc-pair-collar.jpg",
      objectPosition: "62% 52%",
    },
  },
  keychains: {
    steel: {
      src: "/keychains/beagle-luna-front-back.jpg",
      objectPosition: "center 52%",
    },
    brass: {
      src: "/keychains/circle-biscuit-brass-linen.jpg",
      objectPosition: "center 48%",
    },
  },
  necklaces: {
    steel: {
      src: "/necklaces/silhouette-dog-silver-studio.jpg",
      objectPosition: "center 54%",
    },
    brass: {
      src: "/necklaces/circle-muffin-materials.jpg",
      objectPosition: "64% 52%",
    },
  },
  bracelets: {
    steel: {
      src: "/bracelets/circle-lucas-silver-studio.jpg",
      objectPosition: "center 52%",
    },
    brass: {
      src: "/bracelets/circle-biscuit-gold.jpg",
      objectPosition: "center 50%",
    },
  },
};

export function getProductMetalMedia(
  slug: string,
  metal: MetalKey,
  fallbackSrc?: string
): MetalMediaEntry | null {
  const entry = PRODUCT_METAL_MEDIA[slug]?.[metal];
  if (entry) return entry;
  if (fallbackSrc) return { src: fallbackSrc };
  return null;
}

export function getMetalQueryParam(metal: MetalKey): string {
  return metal === "brass" ? "Golden brass" : "Stainless steel";
}
