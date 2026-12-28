"use client";

import { css } from "@emotion/react";
import styled from "@emotion/styled";
import { Link } from "@/i18n/navigation";
import { salon } from "@/components/salonTokens";

export type ButtonVariant = "primary" | "ghost";
export type ButtonSize = "md" | "lg";

type ButtonStyleProps = {
  variant?: ButtonVariant;
  size?: ButtonSize;
};

const buttonStyles = ({ variant = "primary", size = "md" }: ButtonStyleProps) => css`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  font-family: ${salon.sans};
  font-weight: 600;
  font-size: ${size === "lg" ? "0.95rem" : "0.88rem"};
  letter-spacing: 0.015em;
  padding: ${size === "lg" ? "14px 28px" : "11px 22px"};
  border-radius: 999px;
  cursor: pointer;
  border: 1px solid transparent;
  white-space: nowrap;
  transition: transform 0.15s ease, background 0.18s ease, border-color 0.18s ease,
    color 0.18s ease, box-shadow 0.18s ease;

  &:hover:not(:disabled) {
    transform: translateY(-1px);
  }

  &:active:not(:disabled) {
    transform: translateY(0);
  }

  &:focus-visible {
    outline: 2px solid ${salon.accent};
    outline-offset: 2px;
  }

  &:disabled {
    cursor: not-allowed;
    opacity: 0.45;
    transform: none;
    box-shadow: none;
  }

  @media (prefers-reduced-motion: reduce) {
    transition: background 0.18s ease, border-color 0.18s ease, color 0.18s ease;

    &:hover:not(:disabled),
    &:active:not(:disabled) {
      transform: none;
    }
  }

  ${variant === "ghost"
    ? css`
        background: transparent;
        color: ${salon.ink};
        border-color: ${salon.lineStrong};

        &:hover:not(:disabled) {
          border-color: ${salon.accent};
          color: ${salon.accent};
          background: rgba(201, 184, 150, 0.06);
        }
      `
    : css`
        background: ${salon.accent};
        color: ${salon.accentInk};

        &:hover:not(:disabled) {
          background: ${salon.accentHover};
          box-shadow: ${salon.shadowSm};
        }
      `}
`;

const styleConfig = {
  shouldForwardProp: (prop: string) => prop !== "variant" && prop !== "size",
};

export const Button = styled("button", styleConfig)<ButtonStyleProps>`
  ${buttonStyles}
`;

export const ButtonLink = styled(Link, styleConfig)<ButtonStyleProps>`
  ${buttonStyles}
`;
