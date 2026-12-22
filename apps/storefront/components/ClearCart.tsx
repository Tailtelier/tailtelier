"use client";

import { useEffect, useRef } from "react";
import { useCart } from "@/components/hooks/useCart";

/** Empties the local cart once, after a successful checkout. */
export function ClearCart() {
  const { clear, hydrated } = useCart();
  const cleared = useRef(false);
  useEffect(() => {
    // Wait for the persisted cart to load first — clearing before hydration
    // would be overwritten when the provider loads localStorage on mount.
    if (!hydrated || cleared.current) return;
    cleared.current = true;
    clear();
  }, [hydrated, clear]);
  return null;
}
