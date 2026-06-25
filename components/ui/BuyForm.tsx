"use client";

import styled from "@emotion/styled";
import { Button } from "@/components/ui/Button";

/**
 * Styling primitives for the product buy form (components/ProductBuyForm.tsx).
 * Extracted from the former `.buy-*`, `.metal-*`, and `.upload-*` rules in
 * globals.css into reusable Emotion `styled` components, per the project
 * convention that component-scoped styling lives in `styled` components rather
 * than global CSS. Reuses the `--*` design tokens from `:root`, matching the
 * approach in components/Button.tsx and components/Eyebrow.tsx.
 *
 * Kept in one place so the metal selector, upload dropzone, and form layout
 * stay in sync anywhere a buy/configure flow needs them.
 */

// The form shell — a vertical stack of fields above the CTA.
export const BuyFields = styled.form`
  margin: 28px 0 4px;
  display: grid;
  gap: 22px;
`;

// A single labelled field within the form.
export const BuyField = styled.div`
  display: grid;
  gap: 10px;
`;

// The small uppercase caption that sits above a field's controls.
export const BuyLabel = styled.span`
  font-size: 0.78rem;
  text-transform: uppercase;
  letter-spacing: 0.12em;
  font-weight: 600;
  color: var(--ink-soft);
`;

// The wrapping row of selectable metal chips.
export const MetalOptions = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
`;

/**
 * A single selectable metal option. The selected state is driven by the
 * `aria-pressed="true"` attribute the consumer already sets, so no extra prop
 * (or className) is needed to style it.
 */
export const MetalChip = styled.button`
  font-family: var(--sans);
  font-size: 0.9rem;
  font-weight: 500;
  padding: 10px 18px;
  border-radius: 999px;
  cursor: pointer;
  background: var(--card);
  border: 1px solid var(--line);
  color: var(--ink);
  transition: border-color 0.15s, background 0.15s;

  &:hover {
    border-color: var(--gold);
  }

  &[aria-pressed="true"] {
    background: var(--ink);
    color: var(--bg-soft);
    border-color: var(--ink);
  }
`;

/**
 * The dashed file-upload dropzone. Rendered as a <label> wrapping a hidden
 * <input type="file">, which is visually removed so the whole zone is the
 * click target.
 */
export const UploadDropzone = styled.label`
  display: flex;
  align-items: center;
  justify-content: center;
  border: 1.5px dashed var(--line);
  border-radius: 14px;
  padding: 18px;
  cursor: pointer;
  color: var(--ink-soft);
  font-size: 0.95rem;
  background: var(--bg-soft);
  transition: border-color 0.15s, color 0.15s;

  &:hover {
    border-color: var(--gold);
    color: var(--ink);
  }

  input {
    display: none;
  }
`;

// Helper text shown beneath the upload dropzone.
export const UploadHint = styled.p`
  font-size: 0.82rem;
  color: var(--ink-soft);
`;

// Full-width call-to-action that submits the form. Layout-only tweaks on top
// of the shared Button.
export const BuyCta = styled(Button)`
  width: 100%;
  margin-top: 4px;
`;
