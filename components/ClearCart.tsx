"use client";

import { useEffect } from "react";
import { useCart } from "./CartContext";

/** Empties the local cart once, after a successful checkout. */
export function ClearCart() {
  const { clear } = useCart();
  useEffect(() => {
    clear();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return null;
}
