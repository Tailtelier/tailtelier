"use client";

import { css } from "@emotion/react";
import styled from "@emotion/styled";
import { Link } from "@/i18n/navigation";

export type ButtonVariant = "primary" | "ghost";
export type ButtonSize = "md" | "lg";

type ButtonStyleProps = {
  variant?: ButtonVariant;
  size?: ButtonSize;
};

/**
 * Shared button styling — formerly the `.btn`/`.btn-primary`/`.btn-ghost`/
 * `.btn-lg` utility classes in globals.css. Kept in one place so the variants
 * and the large size stay in sync everywhere a button (or a link styled as a
 * button) is used. Reuses the `--*` design tokens from `:root`.
 *
 * Use `<Button>` for real buttons and `<ButtonLink>` for navigation. Pass
 * `variant` ("primary" | "ghost", default "primary") and `size` ("md" | "lg",
 * default "md"). Layout-only tweaks (full width, margins) still ride on a
 * `className`, which is forwarded as usual.
 */
const buttonStyles = ({ variant = "primary", size = "md" }: ButtonStyleProps) => css`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-family: var(--sans);
  font-weight: 600;
  font-size: ${size === "lg" ? "1rem" : "0.95rem"};
  padding: ${size === "lg" ? "16px 32px" : "13px 26px"};
  border-radius: 999px;
  cursor: pointer;
  border: 1px solid transparent;
  white-space: nowrap;
  transition: transform 0.15s ease, background 0.2s ease, border-color 0.2s ease,
    box-shadow 0.2s ease;

  &:hover {
    transform: translateY(-2px);
  }

  &:active:not(:disabled) {
    transform: translateY(0);
  }

  &:focus-visible {
    outline: 2px solid var(--gold);
    outline-offset: 2px;
  }

  &:disabled {
    cursor: not-allowed;
    opacity: 0.55;
    transform: none;
    box-shadow: none;
  }

  @media (prefers-reduced-motion: reduce) {
    transition: background 0.2s ease, border-color 0.2s ease, box-shadow 0.2s ease;

    &:hover,
    &:active:not(:disabled) {
      transform: none;
    }
  }

  ${variant === "ghost"
    ? css`
        background: transparent;
        color: var(--ink);
        border-color: var(--line);

        &:hover {
          border-color: var(--ink);
        }
      `
    : css`
        background: var(--ink);
        color: var(--bg-soft);

        &:hover {
          background: #1d1914;
          box-shadow: var(--shadow-sm);
        }
      `}
`;

// Keep the styling props out of the rendered DOM/anchor element. `size` is a
// valid HTML attribute, so Emotion would otherwise forward it.
const styleConfig = {
  shouldForwardProp: (prop: string) => prop !== "variant" && prop !== "size",
};

export const Button = styled("button", styleConfig)<ButtonStyleProps>`
  ${buttonStyles}
`;

export const ButtonLink = styled(Link, styleConfig)<ButtonStyleProps>`
  ${buttonStyles}
`;
