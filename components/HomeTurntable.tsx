"use client";

import { useEffect, useRef } from "react";
import styled from "@emotion/styled";
import { useTranslations } from "next-intl";

import { home } from "@/lib/home-theme";
import { useScrollProgress } from "@/components/hooks/useScrollProgress";

/**
 * Scroll-scrubbed turntable: the round portrait bracelet makes one full turn
 * as the page scrolls through a pinned stage, the way Apple's product pages
 * turn a device. The turn is a sequence of pre-rendered frames
 * (`public/home/turntable/`) drawn to a canvas; `--p` from useScrollProgress
 * picks the frame and fades the three captions in turn.
 *
 * Frames load lazily once the section is near, coarse angles first, so the
 * turn is usable early and sharpens as the rest arrive. With reduced motion
 * (or before JavaScript runs) the section is a still of the first frame.
 */

export const TURNTABLE_FRAMES = 120;
const frameSrc = (i: number) =>
  `/home/turntable/f${String(i).padStart(3, "0")}.webp`;

// The frames are rendered on exactly this ground, so the stage matches it.
const GROUND = home.sand;

const CAPTIONS = ["front", "edges", "everyday"] as const;

const reduced = "@media (prefers-reduced-motion: reduce)";

const Section = styled.section`
  position: relative;
  height: 340vh;
  background: ${GROUND};

  ${reduced} {
    height: auto;
  }
`;

const Stage = styled.div`
  position: sticky;
  top: 0;
  height: 100svh;
  overflow: hidden;
  display: grid;
  grid-template-rows: auto minmax(0, 1fr) auto;
  background: ${GROUND};

  ${reduced} {
    position: static;
    height: auto;
    min-height: min(100svh, 900px);
  }
`;

const Head = styled.div`
  position: relative;
  z-index: 1;
  padding: clamp(40px, 7vh, 88px) 32px 0;
  text-align: center;
`;

const Title = styled.h2`
  font-family: ${home.display};
  font-weight: 400;
  font-size: clamp(2.1rem, 4vw, 3.6rem);
  line-height: 1.06;
  letter-spacing: -0.012em;
  color: ${home.ink};
  text-wrap: balance;
`;

const Picture = styled.div`
  position: relative;
  min-height: 0;

  canvas,
  img {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: contain;
  }

  ${reduced} {
    aspect-ratio: 16 / 10;
    canvas {
      display: none;
    }
  }
`;

// Three captions share one slot under the bracelet; each owns a third of the
// turn, fading up as its third begins and away as it ends.
const Captions = styled.div`
  position: relative;
  z-index: 1;
  height: 4.5em;
  margin: 0 auto clamp(32px, 6vh, 72px);
  width: min(92vw, 640px);
  font-family: ${home.sans};
  font-size: clamp(1.05rem, 1.4vw, 1.25rem);
  line-height: 1.5;
  color: ${home.ink};
  text-align: center;

  p {
    position: absolute;
    inset: 0;
    opacity: 0;
    transform: translateY(12px);
  }

  p:nth-of-type(1) {
    opacity: clamp(0, min((var(--p, 0) - 0.02) / 0.08, (0.33 - var(--p, 0)) / 0.06), 1);
    transform: translateY(calc((1 - clamp(0, (var(--p, 0) - 0.02) / 0.08, 1)) * 12px));
  }

  p:nth-of-type(2) {
    opacity: clamp(0, min((var(--p, 0) - 0.36) / 0.08, (0.66 - var(--p, 0)) / 0.06), 1);
    transform: translateY(calc((1 - clamp(0, (var(--p, 0) - 0.36) / 0.08, 1)) * 12px));
  }

  p:nth-of-type(3) {
    opacity: clamp(0, (var(--p, 0) - 0.69) / 0.08, 1);
    transform: translateY(calc((1 - clamp(0, (var(--p, 0) - 0.69) / 0.08, 1)) * 12px));
  }

  ${reduced} {
    height: auto;
    display: grid;
    gap: 6px;

    p {
      position: static;
      opacity: 1 !important;
      transform: none !important;
    }
  }
`;

const Note = styled.p`
  position: absolute;
  right: 20px;
  bottom: 14px;
  z-index: 1;
  font-family: ${home.sans};
  font-size: 0.78rem;
  color: ${home.inkSoft};
`;

// Load order: the four quarter turns, then every eighth, fourth, second and
// finally every frame, so any scroll position soon has a near neighbour.
function loadOrder(n: number): number[] {
  const seen = new Set<number>();
  const order: number[] = [];
  for (const step of [30, 15, 8, 4, 2, 1]) {
    for (let i = 0; i < n; i += step) {
      if (!seen.has(i)) {
        seen.add(i);
        order.push(i);
      }
    }
  }
  return order;
}

export function HomeTurntable() {
  const t = useTranslations("home.turntable");
  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useScrollProgress(sectionRef, "pin");

  useEffect(() => {
    const section = sectionRef.current;
    const canvas = canvasRef.current;
    if (!section || !canvas) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const frames: (HTMLImageElement | null)[] = new Array(TURNTABLE_FRAMES).fill(null);
    let shown = -1;
    let raf = 0;
    let started = false;

    const nearestLoaded = (i: number) => {
      for (let d = 0; d < TURNTABLE_FRAMES; d++) {
        const a = frames[(i + d) % TURNTABLE_FRAMES];
        if (a) return a;
        const b = frames[(i - d + TURNTABLE_FRAMES) % TURNTABLE_FRAMES];
        if (b) return b;
      }
      return null;
    };

    const draw = () => {
      raf = 0;
      const p = parseFloat(section.style.getPropertyValue("--p") || "0");
      const i = Math.round(p * TURNTABLE_FRAMES) % TURNTABLE_FRAMES;
      const img = nearestLoaded(i);
      if (!img) return;
      const key = frames.indexOf(img);
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
        shown = -1;
      }
      if (key === shown) return;
      shown = key;
      // Contain: the whole frame shows; its own ground fills the rest. On a
      // portrait screen, zoom in a little: the bracelet's widest sweep only
      // uses ~78% of the frame's width, so 1.2× still never clips it.
      const zoom = w < h ? 1.2 : 1;
      const s = zoom * Math.min(canvas.width / img.naturalWidth, canvas.height / img.naturalHeight);
      const dw = img.naturalWidth * s;
      const dh = img.naturalHeight * s;
      ctx.fillStyle = GROUND;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, (canvas.width - dw) / 2, (canvas.height - dh) / 2, dw, dh);
    };
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(draw);
    };

    const start = () => {
      if (started) return;
      started = true;
      for (const i of loadOrder(TURNTABLE_FRAMES)) {
        const img = new Image();
        img.decoding = "async";
        img.onload = () => {
          frames[i] = img;
          schedule();
        };
        img.src = frameSrc(i);
      }
    };

    // Begin loading a viewport ahead of the section.
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          start();
          io.disconnect();
        }
      },
      { rootMargin: "100% 0px" }
    );
    io.observe(section);

    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      io.disconnect();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <Section ref={sectionRef} aria-labelledby="turntable-title">
      <Stage>
        <Head>
          <Title id="turntable-title">{t("title")}</Title>
        </Head>
        <Picture>
          {/* The first frame doubles as the still for reduced motion and no-JS. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={frameSrc(0)} alt={t("alt")} />
          <canvas ref={canvasRef} aria-hidden="true" />
        </Picture>
        <Captions>
          {CAPTIONS.map((key) => (
            <p key={key}>{t(`captions.${key}`)}</p>
          ))}
        </Captions>
        <Note>{t("note")}</Note>
      </Stage>
    </Section>
  );
}
