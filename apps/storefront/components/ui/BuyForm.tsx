"use client";

import styled from "@emotion/styled";
import { Button } from "@/components/ui/Button";

import { visuallyHidden } from "@/components/ui/styles";

/**
 * Styling primitives for the product buy form (components/ProductBuyForm.tsx).
 * Extracted from the former `.buy-*`, `.metal-*`, and `.upload-*` rules in
 * globals.css into reusable Emotion `styled` components, per the project
 * convention that component-scoped styling lives in `styled` components rather
 * than global CSS. Reuses the `--*` design tokens from `:root`, matching the
 * approach in components/Button.tsx.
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
  position: relative;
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
  transition: border-color 0.15s ease, background 0.15s ease, color 0.15s ease,
    transform 0.1s ease;

  &:hover {
    border-color: var(--gold);
  }

  &:active {
    transform: scale(0.98);
  }

  &:focus-visible {
    outline: 2px solid var(--gold);
    outline-offset: 2px;
  }

  &[aria-pressed="true"] {
    background: var(--btn-primary-bg);
    color: var(--btn-primary-fg);
    border-color: var(--btn-primary-bg);
  }

  @media (prefers-reduced-motion: reduce) {
    transition: none;
    &:active {
      transform: none;
    }
  }
`;

// The file <input>, kept visually hidden (instead of `display: none`) so
// keyboard users can tab to it and open the file picker; triggered via the
// dropzone/"Change" labels' htmlFor.
export const UploadInput = styled.input`
  ${visuallyHidden}
`;

/**
 * The dashed file-upload dropzone, shown before a photo is chosen. Rendered as
 * a <label htmlFor> tied to the visually hidden <UploadInput>, so the whole zone
 * is the click target and displays a brass focus ring when the input has focus.
 */
export const UploadDropzone = styled.label`
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  border: 1.5px dashed var(--line);
  border-radius: 14px;
  padding: 18px;
  cursor: pointer;
  color: var(--ink-soft);
  font-size: 0.95rem;
  background: var(--bg-soft);
  transition: border-color 0.15s ease, color 0.15s ease, background 0.15s ease;

  &:hover {
    border-color: var(--gold);
    color: var(--ink);
  }

  input[type="file"]:focus-visible + & {
    outline: 2px solid var(--gold);
    outline-offset: 2px;
    border-color: var(--gold);
    color: var(--ink);
  }
`;

/**
 * The preview card shown once a photo is chosen: a thumbnail of the selected
 * image alongside its name, size, and change/remove actions. Replaces the
 * dropzone so the customer sees their pet, not a file name.
 */
export const UploadPreview = styled.div`
  display: flex;
  align-items: center;
  gap: 14px;
  border: 1px solid var(--line);
  border-radius: 14px;
  padding: 12px;
  background: var(--bg-soft);
`;

// The square thumbnail of the chosen photo.
export const UploadThumb = styled.img`
  width: 64px;
  height: 64px;
  flex-shrink: 0;
  object-fit: cover;
  border-radius: 10px;
  border: 1px solid var(--line);
`;

// The text column beside the thumbnail (name, size, actions).
export const UploadMeta = styled.div`
  display: grid;
  gap: 4px;
  min-width: 0;
  flex: 1;
`;

// The chosen file's name, truncated rather than wrapped.
export const UploadFileName = styled.span`
  font-size: 0.9rem;
  font-weight: 500;
  color: var(--ink);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

// The chosen file's human-readable size.
export const UploadFileSize = styled.span`
  font-size: 0.78rem;
  color: var(--ink-soft);
  font-variant-numeric: tabular-nums;
`;

/**
 * Upload status line under the file size: "Saving photo…", "Photo saved", or a
 * gentle fallback note. The `data-state` attribute (set by the consumer) tints
 * the success state; everything else stays muted so a failed save reads as
 * reassurance, not an error.
 */
export const UploadStatus = styled.span`
  font-size: 0.78rem;
  color: var(--ink-soft);

  &[data-state="done"] {
    color: var(--gold-deep);
    font-weight: 500;
  }
`;

// The row of change/remove actions under the file name.
export const UploadActions = styled.div`
  display: flex;
  gap: 14px;
  margin-top: 2px;
`;

// Shared look for the small link-style upload actions (Change / Remove).
const uploadActionStyles = `
  font-family: var(--sans);
  font-size: 0.8rem;
  font-weight: 500;
  padding: 0;
  background: none;
  border: none;
  cursor: pointer;
  color: var(--ink-soft);
  text-decoration: underline;
  text-underline-offset: 3px;
  transition: color 0.15s ease;

  &:hover {
    color: var(--ink);
  }

  &:focus-visible {
    outline: 2px solid var(--gold);
    outline-offset: 2px;
    border-radius: 3px;
  }
`;

// The "Remove" action — clears the chosen photo.
export const UploadAction = styled.button`
  ${uploadActionStyles}
`;

// The "Change" action — a <label> tied to the hidden file input via htmlFor,
// so clicking it re-opens the picker. Styled to match UploadAction and shows a
// brass focus ring when the hidden file input is focused via keyboard.
export const UploadChange = styled.label`
  ${uploadActionStyles}

  input[type="file"]:focus-visible ~ div & {
    outline: 2px solid var(--gold);
    outline-offset: 2px;
    border-radius: 3px;
    color: var(--ink);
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
