"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";
import styled from "@emotion/styled";
import { keyframes } from "@emotion/react";
import { useTranslations } from "next-intl";

import { home } from "@/lib/home-theme";
import { PillLink, TextLink } from "@/components/ui/Home";
import { useScrollProgress } from "@/components/hooks/useScrollProgress";
import { ArrowIcon } from "./ArrowIcon";

type Photo = { src: string; alt: string };

const tablet = "@media (max-width: 960px)";
const reduced = "@media (prefers-reduced-motion: reduce)";

// The pendant spin: 96 renders of the pendant turning once on its jump ring,
// each an RGBA sprite (pendant + its shadow) registered to a region of the
// necklace photograph, drawn over a plate of the photo with the pendant
// removed. Rendered from the photo itself, so the first sprite matches it.
// Source and regeneration steps: scripts/pendant-spin/.
const SPIN_FRAMES = 96;
const SPIN_PLATE = "/home/hero/plate.jpg";
const spinSprite = (i: number) =>
  `/home/hero/pendant/p${String(i).padStart(3, "0")}.webp`;
const PHOTO_W = 1200;
const PHOTO_H = 1490;
const SPRITE = { x: 430, y: 640, w: 770, h: 436 };
// The share of the pinned scroll over which the pendant makes its turn; it
// comes back to its engraved face just as the closing lines arrive.
const SPIN_START = 0.3;
const SPIN_END = 0.74;

// The sunlit tan at the edges of the necklace photograph: the stage turns this
// colour as the photo takes over, so the photo seems to fill the screen.
const PHOTO_TAN = "#b39579";

const rise = keyframes`
  from { opacity: 0; transform: translateY(16px); }
  to { opacity: 1; transform: none; }
`;

// Clip-path only: the photos' opacity and transform belong to the scroll.
const reveal = keyframes`
  from { clip-path: inset(12% 0 0 0 round 16px); }
  to { clip-path: inset(0 0 0 0 round 16px); }
`;

/*
 * Scroll-linked hero (desktop): the section is taller than the screen and its
 * stage stays pinned while the page scrolls through it. `--p` (0→1, written by
 * useScrollProgress) drives everything:
 *   - the headline and the second photo drift away first;
 *   - the necklace photo then travels to the centre and grows to the full
 *     height of the screen while the stage turns the photo's own tan, so the
 *     photo dissolves into the page;
 *   - meanwhile the pendant in the photo turns once on its chain;
 *   - finally two lines appear either side of it.
 * `--e` is the eased-in share of that growth. The photo's start position is
 * measured into `--dx`, `--dy`, `--s` on resize.
 */
const Section = styled.section`
  position: relative;
  height: 320vh;
  --e: clamp(0, (var(--p, 0) - 0.12) / 0.5, 1);

  ${tablet} {
    height: auto;
  }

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
  grid-template-columns: minmax(0, 0.9fr) minmax(0, 1.1fr);
  gap: clamp(32px, 4vw, 64px);
  align-items: start;
  padding: 24px 0 0;
  padding-left: max(32px, calc((100vw - ${home.maxw}) / 2 + 32px));
  background: color-mix(
    in srgb,
    ${PHOTO_TAN} calc(var(--e) * 100%),
    ${home.bg}
  );

  ${tablet} {
    position: static;
    height: auto;
    grid-template-columns: 1fr;
    padding: 0 0 48px;
    background: ${home.bg};
  }

  ${reduced} {
    position: static;
    height: auto;
    min-height: min(calc(100svh - 110px), 820px);
    align-items: center;
    background: ${home.bg};
  }
`;

const Copy = styled.div`
  position: relative;
  z-index: 2;
  max-width: 560px;
  align-self: center;
  margin-top: -40px;
  opacity: calc(1 - var(--p, 0) * 4);
  transform: translateY(calc(var(--p, 0) * -120px));

  > * {
    animation: ${rise} 0.9s ${home.ease} both;
  }

  ${tablet} {
    order: 2;
    padding: 0 20px;
    margin-top: 0;
    opacity: 1;
    transform: none;
  }

  ${reduced} {
    opacity: 1;
    transform: none;
    margin-top: 0;

    > * {
      animation: none;
    }
  }
`;

const Title = styled.h1`
  font-family: ${home.display};
  font-weight: 400;
  font-size: clamp(2.6rem, 5vw, 4.6rem);
  line-height: 1.02;
  letter-spacing: -0.015em;
  color: ${home.ink};
  text-wrap: balance;
  margin-bottom: 24px;
`;

const Lead = styled.p`
  font-family: ${home.sans};
  font-size: clamp(1.05rem, 1.25vw, 1.18rem);
  line-height: 1.65;
  color: ${home.inkSoft};
  max-width: 30em;
  margin-bottom: 36px;
  animation-delay: 0.08s !important;
`;

const Actions = styled.div`
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 16px 28px;
  color: ${home.ink};
  animation-delay: 0.16s !important;
`;

// Two photographs side by side, running off the right edge of the page.
const Photos = styled.div`
  display: grid;
  grid-template-columns: minmax(0, 1.2fr) minmax(0, 1fr);
  gap: 14px;
  align-items: start;
  height: min(calc(100svh - 196px), 720px);

  ${tablet} {
    order: 1;
    height: auto;
    grid-template-columns: minmax(0, 1.4fr) minmax(0, 1fr);
    gap: 10px;
    padding: 12px 0 28px 0;
  }
`;

const Frame = styled.div<{ $offset?: boolean }>`
  position: relative;
  height: ${(p) => (p.$offset ? "82%" : "100%")};
  margin-top: ${(p) => (p.$offset ? "18%" : "0")};
  border-radius: ${(p) => (p.$offset ? `${home.radius} 0 0 ${home.radius}` : home.radius)};
  overflow: hidden;
  background: ${home.sand};
  animation: ${reveal} 1.2s ${home.ease} ${(p) => (p.$offset ? "0.15s" : "0s")} both;

  img {
    object-fit: cover;
  }

  ${reduced} {
    animation: none;
  }

  ${tablet} {
    height: auto;
    aspect-ratio: ${(p) => (p.$offset ? "3 / 4" : "4 / 5")};
    margin-top: ${(p) => (p.$offset ? "22%" : "0")};
    margin-left: ${(p) => (p.$offset ? "0" : "20px")};
  }
`;

// The necklace: travels to the centre and grows to the screen's full height,
// its side edges feathering into the matching tan of the stage.
const Hero = styled(Frame)`
  z-index: 1;
  transform-origin: 50% 50%;
  transform: translate(
      calc(var(--dx, 0px) * var(--e)),
      calc(var(--dy, 0px) * var(--e))
    )
    scale(calc(1 + (var(--s, 1) - 1) * var(--e)));
  -webkit-mask-image: linear-gradient(
    to right,
    transparent,
    #000 calc(var(--e) * 14%),
    #000 calc(100% - var(--e) * 14%),
    transparent
  );
  mask-image: linear-gradient(
    to right,
    transparent,
    #000 calc(var(--e) * 14%),
    #000 calc(100% - var(--e) * 14%),
    transparent
  );
  will-change: transform;

  ${tablet} {
    transform: none;
    mask-image: none;
    -webkit-mask-image: none;
    will-change: auto;
  }

  ${reduced} {
    transform: none;
    mask-image: none;
    -webkit-mask-image: none;
  }
`;

// The spinning pendant, drawn over the photo; it fades in as the turn begins
// (its first frame is the photo, so the hand-over is invisible).
const Spin = styled.canvas`
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  opacity: clamp(0, (var(--p, 0) - ${SPIN_START - 0.04}) / 0.04, 1);

  ${tablet} {
    display: none;
  }

  ${reduced} {
    display: none;
  }
`;

const Second = styled(Frame)`
  opacity: calc(1 - var(--p, 0) * 3.5);
  transform: translateX(calc(var(--p, 0) * 70%));

  ${tablet} {
    opacity: 1;
    transform: none;
  }

  ${reduced} {
    opacity: 1;
    transform: none;
  }
`;

// The two closing lines, set either side of the grown photo.
const Lines = styled.div`
  position: absolute;
  inset: 0;
  z-index: 2;
  display: grid;
  grid-template-columns: minmax(0, 1fr) var(--hole, 34vw) minmax(0, 1fr);
  align-items: center;
  padding: 0 max(32px, calc((100vw - ${home.maxw}) / 2 + 32px));
  pointer-events: none;
  opacity: clamp(0, (var(--p, 0) - 0.72) / 0.14, 1);

  p {
    font-family: ${home.display};
    font-weight: 400;
    font-size: clamp(1.9rem, 2.9vw, 3rem);
    line-height: 1.05;
    white-space: nowrap;
    letter-spacing: -0.01em;
    color: ${home.ink};
    transform: translateY(calc((1 - clamp(0, (var(--p, 0) - 0.72) / 0.14, 1)) * 24px));
  }

  p:first-of-type {
    text-align: right;
    padding-right: 24px;
  }

  p:last-of-type {
    grid-column: 3;
    padding-left: 24px;
  }

  ${tablet} {
    display: none;
  }

  ${reduced} {
    display: none;
  }
`;

export function HomeHero({ main, second }: { main: Photo; second: Photo }) {
  const t = useTranslations("home.hero");
  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const heroRef = useRef<HTMLDivElement>(null);
  const spinRef = useRef<HTMLCanvasElement>(null);

  useScrollProgress(sectionRef, "pin");

  // Draw the pendant's turn for the current scroll position.
  useEffect(() => {
    const section = sectionRef.current;
    const hero = heroRef.current;
    const canvas = spinRef.current;
    if (!section || !hero || !canvas) return;
    if (
      window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
      window.matchMedia("(max-width: 960px)").matches
    ) {
      return;
    }
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let plate: HTMLImageElement | null = null;
    const sprites: (HTMLImageElement | null)[] = new Array(SPIN_FRAMES).fill(null);
    let drawn = "";
    let raf = 0;
    let loading = false;

    const nearest = (i: number) => {
      for (let d = 0; d < SPIN_FRAMES; d++) {
        const a = sprites[(i + d) % SPIN_FRAMES];
        if (a) return a;
        const b = sprites[(i - d + SPIN_FRAMES) % SPIN_FRAMES];
        if (b) return b;
      }
      return null;
    };

    const draw = () => {
      raf = 0;
      if (!plate) return;
      const rect = section.getBoundingClientRect();
      const p = Math.min(1, Math.max(0, -rect.top / Math.max(1, rect.height - window.innerHeight)));
      const turn = Math.min(1, Math.max(0, (p - SPIN_START) / (SPIN_END - SPIN_START)));
      const i = Math.round(turn * SPIN_FRAMES) % SPIN_FRAMES;
      const sprite = nearest(i);
      // Back the canvas at the size the photo reaches when fully grown.
      const stage = stageRef.current;
      const scale = (stage && parseFloat(stage.style.getPropertyValue("--s"))) || 1;
      const dpr = Math.min(window.devicePixelRatio || 1, 2) * Math.max(1, scale);
      const w = Math.round(hero.clientWidth * dpr);
      const h = Math.round(hero.clientHeight * dpr);
      const key = `${w}x${h}:${sprite ? sprites.indexOf(sprite) : -1}`;
      if (key === drawn) return;
      drawn = key;
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      // Same cover fit as the photo beneath (object-fit: cover, centred).
      const k = Math.max(w / PHOTO_W, h / PHOTO_H);
      const ox = (w - PHOTO_W * k) / 2;
      const oy = (h - PHOTO_H * k) / 2;
      ctx.clearRect(0, 0, w, h);
      ctx.drawImage(plate, ox, oy, PHOTO_W * k, PHOTO_H * k);
      if (sprite) {
        ctx.drawImage(sprite, ox + SPRITE.x * k, oy + SPRITE.y * k, SPRITE.w * k, SPRITE.h * k);
      }
    };
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(draw);
    };

    // Load the plate, then the turn coarse-to-fine, once the visitor starts
    // scrolling (or shortly after load), so the first paint stays light.
    const load = () => {
      if (loading) return;
      loading = true;
      const img = new window.Image();
      img.onload = () => {
        plate = img;
        schedule();
      };
      img.src = SPIN_PLATE;
      const seen = new Set<number>();
      for (const step of [24, 12, 6, 3, 1]) {
        for (let i = 0; i < SPIN_FRAMES; i += step) {
          if (seen.has(i)) continue;
          seen.add(i);
          const s = new window.Image();
          s.decoding = "async";
          s.onload = () => {
            sprites[i] = s;
            schedule();
          };
          s.src = spinSprite(i);
        }
      }
    };
    const onScroll = () => {
      load();
      schedule();
    };
    const idle = window.setTimeout(load, 2500);

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      window.clearTimeout(idle);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", schedule);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  // Measure where the necklace sits at rest, and how far it must travel and
  // grow to stand centred at the stage's full height.
  useEffect(() => {
    const stage = stageRef.current;
    const hero = heroRef.current;
    if (!stage || !hero) return;
    const measure = () => {
      const w = hero.offsetWidth;
      const h = hero.offsetHeight;
      if (!w || !h) return;
      // Overshoot the stage height so the photo bleeds off top and bottom.
      const s = (stage.clientHeight + 48) / h;
      const dx = stage.clientWidth / 2 - (hero.offsetLeft + w / 2);
      const dy = stage.clientHeight / 2 - (hero.offsetTop + h / 2);
      stage.style.setProperty("--s", s.toFixed(4));
      stage.style.setProperty("--dx", `${dx.toFixed(1)}px`);
      stage.style.setProperty("--dy", `${dy.toFixed(1)}px`);
      // The width the grown photo takes, so the lines sit just outside it.
      stage.style.setProperty("--hole", `${(w * s * 0.86).toFixed(0)}px`);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(stage);
    return () => ro.disconnect();
  }, []);

  return (
    <Section ref={sectionRef}>
      <Stage ref={stageRef}>
        <Copy>
          <Title>{t("title")}</Title>
          <Lead>{t("lead")}</Lead>
          <Actions>
            <PillLink href="/shop">
              {t("cta")}
              <ArrowIcon />
            </PillLink>
            <TextLink href="/#how">{t("ctaSecondary")}</TextLink>
          </Actions>
        </Copy>
        <Photos>
          <Hero ref={heroRef}>
            <Image
              src={main.src}
              alt={main.alt}
              fill
              priority
              sizes="(max-width: 960px) 58vw, 40vw"
            />
            <Spin ref={spinRef} aria-hidden="true" />
          </Hero>
          <Second $offset>
            <Image
              src={second.src}
              alt={second.alt}
              fill
              priority
              sizes="(max-width: 960px) 42vw, 26vw"
            />
          </Second>
        </Photos>
        <Lines aria-hidden="true">
          <p>{t("lineFrom")}</p>
          <p>{t("lineTo")}</p>
        </Lines>
      </Stage>
    </Section>
  );
}
