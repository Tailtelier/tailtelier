"use client";

import { useContext } from "react";
import { CartContext } from "@/components/context/CartContext";

/**
 * Access the cart state/actions provided by `CartProvider`. Throws when used
 * outside a provider so a missing provider surfaces as a clear error rather
 * than a silent `null`.
 */
export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within a CartProvider");
  return ctx;
}
