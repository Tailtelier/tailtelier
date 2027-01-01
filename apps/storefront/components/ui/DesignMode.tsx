"use client";

import styled from "@emotion/styled";

/**
 * Styling primitives for the order-level design-preview choice
 * (components/DesignModeOption.tsx) and its confirmation modal. Shared by the
 * product page buy form and the cart drawer so both surfaces look the same.
 * Reuses the `--*` design tokens from `:root`; the selected state mirrors the
 * metal chips in BuyForm.tsx (ink fill/border).
 */

// The option group: a <fieldset> of two radio cards.
export const DesignOptions = styled.fieldset`
  border: 0;
  margin: 0;
  padding: 0;
  min-width: 0;
  display: grid;
  gap: 10px;

  legend {
    padding: 0;
    margin-bottom: 10px;
  }
`;

// One selectable option: a <label> wrapping a native radio, its title and a
// one-line explanation. The radio itself is visually hidden but stays
// focusable, so keyboard and screen-reader users get standard radio behaviour.
export const DesignOption = styled.label`
  position: relative;
  display: grid;
  grid-template-columns: auto 1fr;
  gap: 12px;
  align-items: start;
  padding: 14px 16px;
  border-radius: 14px;
  border: 1px solid var(--line);
  background: var(--card);
  cursor: pointer;
  transition: border-color 0.15s, box-shadow 0.15s;

  &:hover {
    border-color: var(--gold);
  }

  input {
    position: absolute;
    opacity: 0;
    width: 1px;
    height: 1px;
    pointer-events: none;
  }

  &:has(input:checked) {
    border-color: var(--accent);
    box-shadow: inset 0 0 0 1px var(--accent);
    background: var(--accent-dim);
  }

  &:has(input:focus-visible) {
    outline: 2px solid var(--accent);
    outline-offset: 2px;
  }
`;

// The round indicator in the card's first column; filled when checked.
export const DesignOptionDot = styled.span`
  width: 18px;
  height: 18px;
  margin-top: 2px;
  border-radius: 50%;
  border: 1.5px solid var(--line-strong);
  background: transparent;
  transition: border-color 0.15s, box-shadow 0.15s, background 0.15s;

  label:has(input:checked) & {
    border-color: var(--accent);
    box-shadow: inset 0 0 0 4px var(--bg-soft);
    background: var(--accent);
  }
`;

// The text column beside the radio dot: title and explanation, stacked.
export const DesignOptionBody = styled.span`
  display: grid;
  gap: 2px;
  min-width: 0;
`;


export const DesignOptionTitle = styled.span`
  font-size: 1rem;
  font-weight: 600;
  color: var(--ink);
`;

export const DesignOptionText = styled.span`
  font-size: 0.84rem;
  line-height: 1.45;
  color: var(--ink-soft);
`;

// The small note under the options reminding that the choice is order-wide.
export const DesignOptionsNote = styled.p`
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 0.8rem;
  color: var(--ink-soft);
`;

// One line under the heading saying what the choice is about.
export const DesignOptionsIntro = styled.p`
  margin-top: -4px;
  font-size: 0.88rem;
  color: var(--ink-soft);
`;

/**
 * The Add to Cart confirmation modal, built on the native <dialog> element
 * (opened with showModal()), which provides the backdrop, focus containment
 * and Escape to close. Layout, top to bottom: close button, centered title and
 * lead, divider, checklist of what the option means, a tinted box with the
 * order-wide scope, the two actions side by side, and a footnote.
 */
export const DesignDialog = styled.dialog`
  position: relative;
  width: min(520px, calc(100vw - 32px));
  max-height: calc(100dvh - 32px);
  margin: auto;
  padding: 32px 28px 22px;
  border: 1px solid var(--line-strong);
  border-radius: var(--radius);
  background: var(--bg-soft);
  color: var(--ink);
  box-shadow: var(--shadow);

  &::backdrop {
    background: rgba(43, 38, 32, 0.48);
  }

  h2 {
    font-family: var(--serif);
    font-size: 1.35rem;
    font-weight: 600;
    line-height: 1.3;
    text-align: center;
    padding: 0 24px;

    /* Focused programmatically on open; no ring on a non-interactive title. */
    &:focus {
      outline: none;
    }
  }

  strong {
    color: var(--ink);
  }

  @media (max-width: 480px) {
    padding: 28px 20px 18px;
  }
`;

// Top-right ✕; closing this way is a cancel.
export const DesignDialogClose = styled.button`
  position: absolute;
  top: 14px;
  right: 14px;
  display: grid;
  place-items: center;
  width: 32px;
  height: 32px;
  border: 0;
  border-radius: 50%;
  background: transparent;
  color: var(--ink-soft);
  cursor: pointer;

  &:hover {
    color: var(--ink);
    background: var(--bg);
  }
`;

// One line under the title saying what the option is.
export const DesignDialogLead = styled.p`
  margin-top: 10px;
  padding-bottom: 20px;
  border-bottom: 1px solid var(--line);
  font-size: 0.95rem;
  line-height: 1.55;
  color: var(--ink-soft);
  text-align: center;
`;

// What the option means, as a short checklist.
export const DesignDialogList = styled.ul`
  list-style: none;
  margin: 18px 0 0;
  padding: 0;
  display: grid;
  gap: 12px;

  li {
    display: flex;
    align-items: flex-start;
    gap: 12px;
    font-size: 0.98rem;
    line-height: 1.45;
    color: var(--ink);
  }

  svg {
    flex-shrink: 0;
    margin-top: 2px;
    color: var(--ink-soft);
  }
`;

// The order-wide scope, in a tinted box so it isn't missed.
export const DesignDialogScope = styled.p`
  display: flex;
  align-items: flex-start;
  gap: 10px;
  margin-top: 18px;
  padding: 14px 16px;
  border-radius: 12px;
  background: var(--bg);
  font-size: 0.92rem;
  line-height: 1.5;
  color: var(--ink);

  svg {
    flex-shrink: 0;
    margin-top: 1px;
    color: var(--ink-soft);
  }
`;

// The action row: cancel + confirm as two equal columns, stacking on narrow
// screens with the confirm on top.
export const DesignDialogActions = styled.div`
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
  margin-top: 18px;

  button {
    width: 100%;
    padding-inline: 14px;
    white-space: normal;
  }

  @media (max-width: 400px) {
    grid-template-columns: 1fr;

    button:last-child {
      order: -1;
    }
  }
`;

// The quiet line under the buttons.
export const DesignDialogFootnote = styled.p`
  margin-top: 14px;
  font-size: 0.82rem;
  line-height: 1.5;
  color: var(--ink-soft);
  text-align: center;
`;

/**
 * The cart's compact view: one tinted card showing the order's current choice
 * (carried over from the product page) with an Edit link that reveals the
 * full two-card picker.
 */
export const DesignSummary = styled.div`
  display: grid;
  grid-template-columns: auto 1fr auto;
  gap: 4px 12px;
  align-items: start;
  margin-top: 10px;
  padding: 14px 16px;
  border-radius: 14px;
  background: color-mix(in srgb, var(--line) 45%, var(--bg));

  > svg {
    margin-top: 2px;
    color: var(--ink-soft);
  }
`;

// "Edit": a text button styled as an underlined link, top-right of the summary.
export const DesignSummaryEdit = styled.button`
  padding: 0;
  border: 0;
  background: none;
  font: inherit;
  font-size: 0.88rem;
  color: var(--ink-soft);
  text-decoration: underline;
  text-underline-offset: 3px;
  cursor: pointer;

  &:hover {
    color: var(--ink);
  }

  &:focus-visible {
    outline: 2px solid var(--gold);
    outline-offset: 2px;
  }
`;

// The note under the compact summary.
export const DesignSummaryNote = styled.p`
  margin-top: 8px;
  font-size: 0.8rem;
  color: var(--ink-soft);
`;
