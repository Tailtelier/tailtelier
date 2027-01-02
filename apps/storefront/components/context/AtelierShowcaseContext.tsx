"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

export type MetalKey = "steel" | "brass";

export const METAL_QUERY_LABELS: Record<MetalKey, string> = {
  steel: "Stainless steel",
  brass: "Golden brass",
};

export const ATELIER_KEEPSAKE_IMAGES: Record<
  string,
  { steel: string; brass: string; reverseSteel?: string; reverseBrass?: string }
> = {
  "collar-tags": {
    steel: "/atelier/keepsake-collar-tag-steel.webp",
    brass: "/atelier/keepsake-collar-tag-brass.webp",
    reverseSteel: "/atelier/keepsake-collar-tag-reverse-steel.webp",
    reverseBrass: "/atelier/keepsake-collar-tag-reverse-brass.webp",
  },
  keychains: {
    steel: "/atelier/keepsake-keychain-steel.webp",
    brass: "/atelier/keepsake-keychain-brass.webp",
  },
  necklaces: {
    steel: "/atelier/keepsake-necklace-steel.webp",
    brass: "/atelier/keepsake-necklace-brass.webp",
  },
  bracelets: {
    steel: "/atelier/keepsake-bracelet-steel.webp",
    brass: "/atelier/keepsake-bracelet-brass.webp",
  },
};

export const ATELIER_CRAFT_LAYERS: Record<
  MetalKey,
  {
    rawSheet: string;
    wasteSheet: string;
    engravePlate: string;
    rawDisc: string;
    finalTag: string;
  }
> = {
  steel: {
    rawSheet: "/atelier/craft-raw-sheet-steel.webp",
    wasteSheet: "/atelier/craft-waste-sheet-steel.webp",
    engravePlate: "/atelier/craft-engrave-plate-steel.webp",
    rawDisc: "/atelier/craft-raw-disc-steel.webp",
    finalTag: "/atelier/keepsake-collar-tag-steel.webp",
  },
  brass: {
    rawSheet: "/atelier/craft-raw-sheet-brass.webp",
    wasteSheet: "/atelier/craft-waste-sheet-brass.webp",
    engravePlate: "/atelier/craft-engrave-plate-brass.webp",
    rawDisc: "/atelier/craft-raw-disc-brass.webp",
    finalTag: "/atelier/keepsake-collar-tag-brass.webp",
  },
};

let keepsakesPreloaded = false;

function preloadAllKeepsakeMetals() {
  if (keepsakesPreloaded || typeof window === "undefined") return;
  keepsakesPreloaded = true;
  const urls: string[] = [];
  for (const entry of Object.values(ATELIER_KEEPSAKE_IMAGES)) {
    urls.push(entry.steel, entry.brass);
    if (entry.reverseSteel) urls.push(entry.reverseSteel);
    if (entry.reverseBrass) urls.push(entry.reverseBrass);
  }
  for (const url of urls) {
    const img = new window.Image();
    img.decoding = "async";
    img.src = url;
    if (typeof img.decode === "function") {
      img.decode().catch(() => {});
    }
  }
}

type AtelierShowcaseContextValue = {
  metal: MetalKey;
  setMetal: (next: MetalKey) => void;
};

const AtelierShowcaseContext = createContext<AtelierShowcaseContextValue | null>(
  null
);

export function AtelierShowcaseProvider({ children }: { children: ReactNode }) {
  const [metal, setMetalState] = useState<MetalKey>("steel");

  useEffect(() => {
    preloadAllKeepsakeMetals();
  }, []);

  const setMetal = useCallback((next: MetalKey) => {
    setMetalState(next);
  }, []);

  const value = useMemo<AtelierShowcaseContextValue>(
    () => ({ metal, setMetal }),
    [metal, setMetal]
  );

  return (
    <AtelierShowcaseContext.Provider value={value}>
      {children}
    </AtelierShowcaseContext.Provider>
  );
}

export function useAtelierShowcase(): AtelierShowcaseContextValue {
  const ctx = useContext(AtelierShowcaseContext);
  const [fallbackMetal, setFallbackMetal] = useState<MetalKey>("steel");
  if (ctx) return ctx;
  return { metal: fallbackMetal, setMetal: setFallbackMetal };
}
