"use client";

import {
  createContext,
  useCallback,
  useContext,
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

type AtelierShowcaseContextValue = {
  metal: MetalKey;
  setMetal: (next: MetalKey) => void;
};

const AtelierShowcaseContext = createContext<AtelierShowcaseContextValue | null>(
  null
);

export function AtelierShowcaseProvider({ children }: { children: ReactNode }) {
  const [metal, setMetalState] = useState<MetalKey>("steel");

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
