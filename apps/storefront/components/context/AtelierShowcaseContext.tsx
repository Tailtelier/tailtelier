"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";

export type AtelierMetal = "steel" | "brass";
export type AtelierPieceSlug =
  | "collar-tags"
  | "keychains"
  | "necklaces"
  | "bracelets";

interface AtelierShowcaseContextValue {
  metal: AtelierMetal;
  setMetal: (next: AtelierMetal) => void;
  activeSlug: AtelierPieceSlug;
  setActiveSlug: (slug: AtelierPieceSlug) => void;
}

const AtelierShowcaseContext =
  createContext<AtelierShowcaseContextValue | null>(null);

/**
 * Coordinates the selected metal finish (Stainless Steel / Golden Brass) and
 * active keepsake piece between the pinned hero scroll stage and the `#shop`
 * interactive product cards directly below it.
 */
export function AtelierShowcaseProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [metal, setMetalState] = useState<AtelierMetal>("steel");
  const [activeSlug, setActiveSlugState] =
    useState<AtelierPieceSlug>("collar-tags");

  const setMetal = useCallback((next: AtelierMetal) => {
    setMetalState(next);
  }, []);

  const setActiveSlug = useCallback((slug: AtelierPieceSlug) => {
    setActiveSlugState(slug);
  }, []);

  const value = useMemo(
    () => ({ metal, setMetal, activeSlug, setActiveSlug }),
    [metal, setMetal, activeSlug, setActiveSlug]
  );

  return (
    <AtelierShowcaseContext.Provider value={value}>
      {children}
    </AtelierShowcaseContext.Provider>
  );
}

/**
 * Returns the shared showcase state when rendered inside the home-page
 * showcase (`Hero` + `#shop`), or `null` on standalone routes like `/shop`.
 */
export function useOptionalAtelierShowcase(): AtelierShowcaseContextValue | null {
  return useContext(AtelierShowcaseContext);
}
