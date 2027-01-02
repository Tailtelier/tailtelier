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

export const METAL_QUERY_VALUE: Record<MetalKey, string> = {
  steel: "Stainless steel",
  brass: "Golden brass",
};

const STORAGE_KEY = "tt-metal-preference";

export type MetalPreferenceContextValue = {
  metal: MetalKey;
  setMetal: (next: MetalKey) => void;
  metalQuery: string;
};

const MetalPreferenceContext =
  createContext<MetalPreferenceContextValue | null>(null);

export function MetalPreferenceProvider({ children }: { children: ReactNode }) {
  const [metal, setMetalState] = useState<MetalKey>("steel");

  useEffect(() => {
    try {
      const saved = window.sessionStorage.getItem(STORAGE_KEY);
      if (saved === "steel" || saved === "brass") {
        setMetalState(saved);
      }
    } catch {
      // Ignore storage access errors in private browsing.
    }
  }, []);

  const setMetal = useCallback((next: MetalKey) => {
    setMetalState(next);
    try {
      window.sessionStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Ignore storage access errors in private browsing.
    }
  }, []);

  const value = useMemo<MetalPreferenceContextValue>(
    () => ({
      metal,
      setMetal,
      metalQuery: METAL_QUERY_VALUE[metal],
    }),
    [metal, setMetal]
  );

  return (
    <MetalPreferenceContext.Provider value={value}>
      {children}
    </MetalPreferenceContext.Provider>
  );
}

const FALLBACK_VALUE: MetalPreferenceContextValue = {
  metal: "steel",
  setMetal: () => {},
  metalQuery: METAL_QUERY_VALUE.steel,
};

export function useMetalPreference(): MetalPreferenceContextValue {
  const ctx = useContext(MetalPreferenceContext);
  return ctx ?? FALLBACK_VALUE;
}
