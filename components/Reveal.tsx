"use client";

import { useEffect } from "react";

/**
 * Mounts a single IntersectionObserver that animates any element
 * carrying the `data-reveal` attribute as it scrolls into view.
 */
export function Reveal() {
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
  }, []);

  return null;
}
