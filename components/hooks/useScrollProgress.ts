"use client";

import { useEffect, type RefObject } from "react";

/**
 * Writes how far the page has scrolled through `ref`'s element into the CSS
 * custom property `--p` on that element, from 0 to 1, once per frame while
 * scrolling. Styles read it with `calc()`, so a scroll-linked animation never
 * re-renders React.
 *
 * `mode` picks the range:
 * - "pin": 0 when the element's top reaches the viewport top, 1 when its
 *   bottom reaches the viewport bottom (for a tall section with a sticky
 *   child).
 * - "pass": 0 when the element's top enters at the bottom of the viewport, 1
 *   when its bottom leaves at the top.
 *
 * With `prefers-reduced-motion: reduce` it writes `--p: 1` once and stops.
 */
export function useScrollProgress(
  ref: RefObject<HTMLElement | null>,
  mode: "pin" | "pass" = "pin"
) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      el.style.setProperty("--p", "1");
      return;
    }

    let frame = 0;
    const update = () => {
      frame = 0;
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight;
      const p =
        mode === "pin"
          ? -rect.top / Math.max(1, rect.height - vh)
          : (vh - rect.top) / (rect.height + vh);
      el.style.setProperty("--p", Math.min(1, Math.max(0, p)).toFixed(4));
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [ref, mode]);
}
