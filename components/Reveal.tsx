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
  opacity: 0;
  transform: translateY(18px);
  transition: opacity 0.5s ease, transform 0.5s ease;

  &.is-visible {
    opacity: 1;
    transform: none;
  }
`;

/**
 * Photo reveal for the home page: the photo rises a little while its mask
 * opens upward from the bottom edge. Same `data-reveal` trigger; skipped
 * entirely with reduced motion.
 */
export const photoRevealStyles = css`
  @media (prefers-reduced-motion: no-preference) {
    clip-path: inset(22% 0 0 0 round 16px);
    transform: translateY(48px);
    transition: clip-path 1.2s cubic-bezier(0.16, 1, 0.3, 1),
      transform 1.2s cubic-bezier(0.16, 1, 0.3, 1);

    /* Open past the edges so a revealed photo's shadow or mat isn't clipped. */
    &.is-visible {
      clip-path: inset(-80px -80px -80px -80px round 16px);
      transform: none;
    }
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
    if (!("IntersectionObserver" in window)) {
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
      { threshold: 0.12 }
    );
    els.forEach((el, i) => {
      el.style.transitionDelay = `${(i % 4) * 0.06}s`;
      io.observe(el);
    });
    return () => io.disconnect();
  }, [pathname]);

  return null;
}
