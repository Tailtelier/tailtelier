"use client";

import { useEffect, useRef, useState } from "react";
import { keyframes } from "@emotion/react";
import styled from "@emotion/styled";

/**
 * A generic progress stepper. It knows nothing about any particular flow: the
 * caller supplies the ordered steps and which one is current, and the stepper
 * derives each step's state from that.
 *
 *   <Stepper
 *     steps={[{ key: "paid", label: "Paid" }, { key: "design", label: "Design" }]}
 *     current="design"
 *     ariaLabel="Order progress"
 *     stateLabels={{ completed: "completed", current: "current step", upcoming: "not started" }}
 *   />
 *
 * Steps before `current` are completed (solid circle with a check), `current`
 * is highlighted (gold ring + dot, bold label) and the rest are not reached
 * (hollow circle). If `current` matches no step, every step is not reached.
 *
 * The current marker gently pulses to show live progress. Pass `pulse={false}`
 * to turn that off (it is also disabled automatically for visitors who prefer
 * reduced motion).
 *
 * When `current` moves forward while mounted, the change is animated: each step
 * just finished pops and draws its check, its connector fills, then the new
 * current step pops in. The animation waits until the list is on screen, and
 * is skipped for visitors who prefer reduced motion.
 *
 * Accessibility: an ordered list; the current item carries aria-current="step";
 * each item has visually hidden text naming its state. Because that text is
 * user-facing copy, the caller passes it in (already translated) rather than
 * the stepper owning any strings.
 *
 * Layout: horizontal by default, vertical at the storefront's 640px mobile
 * breakpoint. `variant="compact"` is a slim, always-horizontal row of small
 * dots with the labels kept only for screen readers — for tight spots such as
 * a phone summary card, where the caller shows the current step's name
 * itself. Reuses the `--*` design tokens from `:root`.
 */
export type StepperStep = { key: string; label: string };
export type StepState = "completed" | "current" | "upcoming";
export type StepperVariant = "default" | "compact";

export type StepperProps = {
  steps: readonly StepperStep[];
  /** The `key` of the current step. */
  current: string;
  /** Accessible name for the whole list (e.g. "Order progress"). */
  ariaLabel: string;
  /** Screen-reader text appended to each step according to its state. */
  stateLabels: Record<StepState, string>;
  /** Pulse the current step's marker. Defaults to true. */
  pulse?: boolean;
  /** The current step is a milestone already reached (e.g. "Design
   *  Confirmed"): show it ticked like a completed step, still marked as the
   *  current one for screen readers, with the line onward not yet filled. */
  currentDone?: boolean;
  /** "compact": small dots, always horizontal, labels screen-reader only. */
  variant?: StepperVariant;
  className?: string;
  ref?: React.Ref<HTMLOListElement>;
};

export function Stepper({
  steps,
  current,
  ariaLabel,
  stateLabels,
  pulse = true,
  currentDone = false,
  variant = "default",
  className,
  ref,
}: StepperProps) {
  const currentIndex = steps.findIndex((s) => s.key === current);

  // Remember where the stepper was so a forward move can be animated. Adjusted
  // during render (not in an effect) so the first paint of the new state
  // already carries the animation's starting frame.
  const [prevIndex, setPrevIndex] = useState(currentIndex);
  const [advanceFrom, setAdvanceFrom] = useState<number | null>(null);
  if (currentIndex !== prevIndex) {
    setPrevIndex(currentIndex);
    setAdvanceFrom(prevIndex >= 0 && currentIndex > prevIndex ? prevIndex : null);
  }

  // Hold the animation (paused on its first frame) until the list is visible.
  const listRef = useRef<HTMLOListElement | null>(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const el = listRef.current;
    if (advanceFrom === null || !el) return;
    if (typeof IntersectionObserver === "undefined") {
      setVisible(true);
      return;
    }
    setVisible(false);
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setVisible(true);
          io.disconnect();
        }
      },
      { threshold: 0.6 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [advanceFrom, currentIndex]);

  const setRefs = (el: HTMLOListElement | null) => {
    listRef.current = el;
    if (typeof ref === "function") ref(el);
    else if (ref) (ref as React.RefObject<HTMLOListElement | null>).current = el;
  };

  return (
    <List
      ref={setRefs}
      aria-label={ariaLabel}
      data-pulse={pulse}
      data-variant={variant}
      data-play={advanceFrom === null || visible}
      className={className}
    >
      {steps.map((step, i) => {
        const isCurrent = currentIndex >= 0 && i === currentIndex;
        const state: StepState =
          currentIndex < 0 || i > currentIndex
            ? "upcoming"
            : i < currentIndex || currentDone
              ? "completed"
              : "current";
        // Part of a forward move: the steps just finished, then the new current.
        const advancing = advanceFrom !== null && i >= advanceFrom && i <= currentIndex;
        return (
          <Item
            key={step.key}
            data-state={state}
            data-advance={advancing ? state : undefined}
            style={
              advancing
                ? ({ "--advance-step": i - advanceFrom } as React.CSSProperties)
                : undefined
            }
            data-edge={isCurrent && currentDone ? true : undefined}
            aria-current={isCurrent ? "step" : undefined}
          >
            <Marker aria-hidden="true">
              {state === "completed" && (
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.2">
                  <path
                    d="M5 12.5l4.5 4.5L19 7.5"
                    pathLength={1}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              )}
            </Marker>
            <Label>
              {step.label}
              <Hidden>{`, ${stateLabels[state]}`}</Hidden>
            </Label>
          </Item>
        );
      })}
    </List>
  );
}

const MARKER = 26;
// Marker size in the compact variant.
const DOT = 18;

// A soft ring that grows out of the current marker and fades. Transform and
// opacity only, so it stays on the compositor.
const pulseRing = keyframes`
  0% {
    transform: scale(1);
    opacity: 0.55;
  }
  70%,
  100% {
    transform: scale(2.1);
    opacity: 0;
  }
`;
const mobile = "@media (max-width: 640px)";

// --- Advance animation ------------------------------------------------------
// Timeline per step k of a forward move (k = 0 is the step just finished):
// its marker pops and draws its check, its connector fills, then the next step
// takes over. The new current marker lands last.
const STEP_MS = 600;
// Short lead-in so the move starts after the list has settled into view.
const LEAD_MS = 300;
const delay = (extra: number) =>
  `calc(var(--advance-step, 0) * ${STEP_MS}ms + ${LEAD_MS + extra}ms)`;
const noMotion = "@media (prefers-reduced-motion: reduce)";

const popIn = keyframes`
  0% {
    transform: scale(0.7);
  }
  55% {
    transform: scale(1.18);
  }
  100% {
    transform: scale(1);
  }
`;
const arrive = keyframes`
  0% {
    transform: scale(0.55);
    opacity: 0.4;
  }
  60% {
    transform: scale(1.15);
    opacity: 1;
  }
  100% {
    transform: scale(1);
    opacity: 1;
  }
`;
const drawCheck = keyframes`
  from {
    stroke-dashoffset: 1;
  }
  to {
    stroke-dashoffset: 0;
  }
`;
const burst = keyframes`
  0% {
    transform: scale(1);
    opacity: 0.8;
  }
  100% {
    transform: scale(2.6);
    opacity: 0;
  }
`;
const fillAcross = keyframes`
  from {
    background-size: 0% 100%;
  }
  to {
    background-size: 100% 100%;
  }
`;
const fillDown = keyframes`
  from {
    background-size: 100% 0%;
  }
  to {
    background-size: 100% 100%;
  }
`;

const List = styled.ol`
  display: flex;
  width: 100%;
  max-width: 720px;
  padding: 0;
  list-style: none;

  /* Room above for the current marker's halo and pulse so it doesn't crowd
     whatever sits over the horizontal layout. */
  margin-top: 8px;

  &[data-variant="compact"] {
    margin-top: 4px;
  }

  ${mobile} {
    &[data-variant="default"] {
      margin-top: 0;
      flex-direction: column;
      /* Shrink to the widest row so the whole column centers in the page,
         with the markers still aligned in one line. */
      width: fit-content;
      max-width: 100%;
    }
  }
`;

const Item = styled.li`
  position: relative;
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  text-align: center;

  /* Connector to the next step, drawn from this step's marker onward. Solid once
     this step is completed, hairline otherwise. */
  &:not(:last-child)::after {
    content: "";
    position: absolute;
    top: ${MARKER / 2 - 1}px;
    left: calc(50% + ${MARKER / 2 + 8}px);
    right: calc(-50% + ${MARKER / 2 + 8}px);
    height: 2px;
    border-radius: 2px;
    background: var(--line);
  }

  /* A ticked current step (data-edge) is reached, but the way onward isn't. */
  &[data-state="completed"]:not(:last-child):not([data-edge])::after {
    background: var(--ink);
  }

  /* Advance: the finished step's connector fills in ink over the hairline. */
  &[data-advance="completed"]:not(:last-child):not([data-edge])::after {
    background: linear-gradient(var(--ink), var(--ink)) no-repeat left top / 100% 100%,
      var(--line);
    animation: ${fillAcross} 420ms ease-in-out both;
    animation-delay: ${delay(200)};
  }

  ${mobile} {
    [data-variant="default"] > &[data-advance="completed"]:not(:last-child):not([data-edge])::after {
      animation-name: ${fillDown};
    }
  }

  [data-play="false"] > &::after {
    animation-play-state: paused;
  }

  ${noMotion} {
    &[data-advance]::after {
      animation: none;
    }
  }

  /* Compact: dots sit at the start of each item and the connector runs to the
     next dot, so the row spans edge to edge (last item is just its dot). */
  [data-variant="compact"] > & {
    gap: 0;
    align-items: flex-start;
  }

  [data-variant="compact"] > &:last-child {
    flex: none;
  }

  [data-variant="compact"] > &:not(:last-child)::after {
    top: ${DOT / 2 - 1}px;
    left: ${DOT + 4}px;
    right: 4px;
  }

  ${mobile} {
    [data-variant="default"] > & {
      flex-direction: row;
      align-items: flex-start;
      gap: 14px;
      text-align: left;
      min-height: 52px;
    }

    [data-variant="default"] > &:last-child {
      min-height: 0;
    }

    [data-variant="default"] > &:not(:last-child)::after {
      top: ${MARKER + 6}px;
      bottom: 6px;
      left: ${MARKER / 2 - 1}px;
      right: auto;
      width: 2px;
      height: auto;
    }
  }
`;

const Marker = styled.span`
  flex: none;
  box-sizing: border-box;
  width: ${MARKER}px;
  height: ${MARKER}px;
  border-radius: 50%;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border: 2px solid var(--ink-soft);
  background: transparent;
  color: var(--bg-soft);
  position: relative;

  svg {
    width: 14px;
    height: 14px;
  }

  /* Completed: solid. */
  [data-state="completed"] > & {
    background: var(--ink);
    border-color: var(--ink);
  }

  /* Current: gold border, inner dot and an offset halo — shape as well as color. */
  [data-state="current"] > & {
    border-color: var(--gold-deep);
    background: var(--bg-soft);
    box-shadow: 0 0 0 4px rgba(176, 141, 87, 0.28);
  }

  [data-state="current"] > &::after {
    content: "";
    width: 10px;
    height: 10px;
    border-radius: 50%;
    background: var(--gold-deep);
  }

  /* Compact: smaller dot, check and halo. */
  [data-variant="compact"] > li > & {
    width: ${DOT}px;
    height: ${DOT}px;

    svg {
      width: 10px;
      height: 10px;
    }
  }

  [data-variant="compact"] > [data-state="current"] > & {
    box-shadow: 0 0 0 3px rgba(176, 141, 87, 0.28);
  }

  [data-variant="compact"] > [data-state="current"] > &::after {
    width: 6px;
    height: 6px;
  }

  /* Advance: the finished step pops, flashes a gold ring and draws its check;
     the new current step lands after the connector has filled. */
  [data-advance="completed"] > & {
    animation: ${popIn} 500ms cubic-bezier(0.34, 1.56, 0.64, 1) both;
    animation-delay: ${delay(0)};
  }

  [data-advance="completed"] > & path {
    stroke-dasharray: 1;
    animation: ${drawCheck} 380ms ease-out both;
    animation-delay: ${delay(120)};
  }

  [data-advance="completed"] > &::before {
    content: "";
    position: absolute;
    inset: -2px;
    border-radius: 50%;
    border: 2px solid var(--gold);
    box-sizing: border-box;
    pointer-events: none;
    animation: ${burst} 800ms ease-out both;
    animation-delay: ${delay(60)};
  }

  [data-advance="current"] > & {
    animation: ${arrive} 560ms cubic-bezier(0.34, 1.56, 0.64, 1) both;
    animation-delay: ${delay(200)};
  }

  [data-play="false"] [data-advance] > &,
  [data-play="false"] [data-advance] > & path,
  [data-play="false"] [data-advance] > &::before {
    animation-play-state: paused;
  }

  ${noMotion} {
    [data-advance] > &,
    [data-advance] > & path,
    [data-advance="completed"] > &::before {
      animation: none;
    }

    [data-advance="completed"] > &::before {
      display: none;
    }
  }

  /* Pulse ring (opt-out via the list's data-pulse="false"). */
  [data-pulse="true"] [data-state="current"] > &::before {
    content: "";
    position: absolute;
    inset: -2px;
    border-radius: 50%;
    border: 2px solid var(--gold);
    box-sizing: border-box;
    pointer-events: none;
    animation: ${pulseRing} 2.2s ease-out infinite;
  }

  @media (prefers-reduced-motion: reduce) {
    [data-pulse="true"] [data-state="current"] > &::before {
      animation: none;
      display: none;
    }
  }
`;

const Label = styled.span`
  font-family: var(--sans);
  font-size: 0.88rem;
  line-height: 1.3;
  color: var(--ink-soft);
  padding-top: 3px;

  [data-state="current"] > & {
    color: var(--ink);
    font-weight: 700;
  }

  [data-state="completed"] > & {
    color: var(--ink);
  }

  [data-edge] > & {
    font-weight: 700;
  }

  /* Compact: labels are for screen readers only. */
  [data-variant="compact"] > li > & {
    position: absolute;
    width: 1px;
    height: 1px;
    margin: -1px;
    padding: 0;
    overflow: hidden;
    clip: rect(0, 0, 0, 0);
    white-space: nowrap;
    border: 0;
  }
`;

const Hidden = styled.span`
  position: absolute;
  width: 1px;
  height: 1px;
  margin: -1px;
  padding: 0;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
`;
