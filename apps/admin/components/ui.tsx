"use client";

import styled from "@emotion/styled";

// Shared design primitives for the studio admin portal. Styling lives in these
// Emotion components (per the project convention) rather than globals.css. The
// tokens mirror the marketing components' inlined palette so the admin feels
// like the same brand without depending on the `:root` variables.
export const token = {
  bg: "#fffdf9",
  bgSoft: "#fbf6ee",
  ink: "#2b2620",
  inkSoft: "#6b6256",
  line: "#e6ddcf",
  gold: "#b08d57",
  goldDeep: "#8a6d3f",
  card: "#ffffff",
  danger: "#8b3c3c",
  shadowSm: "0 8px 24px -16px rgba(43, 38, 32, 0.4)",
  maxw: "1100px",
  serif: "var(--font-fraunces), Georgia, serif",
  sans: "var(--font-inter), system-ui, sans-serif",
};

export const mobile = "@media (max-width: 640px)";

export const AdminMain = styled.main`
  min-height: 60vh;
  background: ${token.bg};
  color: ${token.ink};
  font-family: ${token.sans};
`;

export const Container = styled.div`
  max-width: ${token.maxw};
  margin: 0 auto;
  padding: 40px 24px 72px;
`;

export const Bar = styled.header`
  position: sticky;
  top: 0;
  z-index: 50;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 16px 24px;
  background: rgba(255, 255, 255, 0.92);
  backdrop-filter: blur(12px);
  border-bottom: 1px solid ${token.line};
`;

export const Brand = styled.div`
  font-family: ${token.serif};
  font-weight: 600;
  font-size: 1.05rem;
  letter-spacing: 0.02em;
  color: ${token.ink};
  display: flex;
  align-items: baseline;
  gap: 10px;

  small {
    font-family: ${token.sans};
    font-weight: 500;
    font-size: 0.72rem;
    text-transform: uppercase;
    letter-spacing: 0.12em;
    color: ${token.goldDeep};
  }
`;

export const PageTitle = styled.h1`
  font-family: ${token.serif};
  font-size: 1.9rem;
  font-weight: 600;
  margin: 0 0 4px;
`;

export const Subtle = styled.p`
  color: ${token.inkSoft};
  font-size: 0.92rem;
  margin: 0;
`;

export const Card = styled.div`
  background: ${token.card};
  border: 1px solid ${token.line};
  border-radius: 16px;
  box-shadow: ${token.shadowSm};
  padding: 24px;
`;

export const Button = styled("button", {
  shouldForwardProp: (prop) => prop !== "variant",
})<{ variant?: "primary" | "ghost" | "danger" }>`
  font-family: ${token.sans};
  font-size: 0.9rem;
  font-weight: 600;
  padding: 10px 18px;
  border-radius: 999px;
  border: 1px solid transparent;
  cursor: pointer;
  transition: opacity 0.15s ease, background 0.15s ease,
    border-color 0.15s ease, color 0.15s ease, box-shadow 0.15s ease;

  ${({ variant }) =>
    variant === "ghost"
      ? `
        background: transparent;
        color: ${token.goldDeep};
        border-color: ${token.line};

        &:hover:not(:disabled) {
          background: ${token.bgSoft};
          border-color: ${token.ink};
          color: ${token.ink};
        }
        &:active:not(:disabled) {
          background: ${token.line};
        }
      `
      : variant === "danger"
        ? `
          background: transparent;
          color: ${token.danger};
          border-color: #eccaca;

          &:hover:not(:disabled) {
            background: #f7e7e7;
            border-color: ${token.danger};
          }
          &:active:not(:disabled) {
            background: #f1d6d6;
          }
        `
        : `
          background: ${token.ink};
          color: #fff;

          &:hover:not(:disabled) {
            background: #1d1914;
            box-shadow: ${token.shadowSm};
          }
          &:active:not(:disabled) {
            background: ${token.ink};
            box-shadow: none;
          }
        `}

  &:focus-visible {
    outline: 2px solid ${token.gold};
    outline-offset: 2px;
  }

  &:disabled {
    opacity: 0.5;
    cursor: default;
  }
`;

export const ErrorText = styled.p`
  color: ${token.danger};
  font-size: 0.88rem;
  margin: 8px 0 0;
`;
