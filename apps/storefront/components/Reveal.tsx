"use client";

import { useEffect } from "react";
import { css } from "@emotion/react";
import { usePathname } from "next/navigation";

/**
 * Shared reveal-on-scroll styling — formerly the global `[data-reveal]` /
 * `[data-reveal].is-visible` rules in globals.css. Interpolate it into any
 * styled component that also carries the `data-reveal` attribute; the
 * <Reveal> observer below toggles the `is-visible` class as the element
 * scrolls into view. Kept beside the observer so the animation's look and
 * behavior live in one place.
 */
export const revealStyles = css`
  opacity: 0.62;
  transition: opacity 0.48s cubic-bezier(0.22, 1, 0.36, 1);

  &.is-visible {
    opacity: 1;
  }

  @media (prefers-reduced-motion: reduce) {
    opacity: 1;
    transition: none;
  }
`;

/**
 * Mounts a single IntersectionObserver that animates any element
 * carrying the `data-reveal` attribute as it scrolls into view.
 *
 * Keyed to the current pathname so the observer is re-created on
 * client-side navigation — the root layout persists across route
 * changes, so an effect that ran only once would never see the new
 * page's elements (leaving them stuck hidden until a full refresh).
 */
export function Reveal() {
  const pathname = usePathname();

  useEffect(() => {
    const els = document.querySelectorAll<HTMLElement>("[data-reveal]");
    const reducedMotion =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reducedMotion || !("IntersectionObserver" in window)) {
      els.forEach((el) => el.classList.add("is-visible"));
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.05 }
    );
    els.forEach((el) => {
      el.style.transitionDelay = "0s";
      io.observe(el);
    });
    return () => io.disconnect();
  }, [pathname]);

  return null;
}
