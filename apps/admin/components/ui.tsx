"use client";

import styled from "@emotion/styled";

// Shared design tokens and layout primitives for the studio admin workbench.
// Archival alabaster workspace, crisp white ledger sheets, deep forest-ink
// navigation chrome, muted sage selection tints, and utilitarian sharp corners.
export const token = {
  bg: "#f3f4f1",
  bgSoft: "#f8f9f7",
  card: "#ffffff",
  ink: "#14211c",
  inkSoft: "#52615a",
  inkMuted: "#6c7a73",
  line: "#d4dbd5",
  lineStrong: "#b9c5bc",
  forest: "#152822",
  forestHover: "#1e3a31",
  forestDeep: "#0e1c17",
  forestText: "#f3f4f1",
  forestMuted: "#9eb3a8",
  forestLine: "rgba(243, 244, 241, 0.14)",
  sage: "#e4ece7",
  sageLine: "#bfd1c6",
  ochre: "#c06c1e",
  ochreInk: "#9c5312",
  ochreBg: "#fdf3e7",
  ochreLine: "#eccaa3",
  danger: "#a12c24",
  dangerBg: "#fbeeed",
  dangerLine: "#e7b9b5",
  success: "#1c5e3a",
  successBg: "#e9f4ee",
  successLine: "#b7d9c4",
  shadowSm: "0 1px 3px rgba(20, 33, 28, 0.06), 0 1px 2px rgba(20, 33, 28, 0.04)",
  maxw: "1180px",
  radius: "6px",
  radiusSm: "4px",
  sans: "var(--font-sans), system-ui, -apple-system, sans-serif",
  mono: "var(--font-mono), ui-monospace, SFMono-Regular, Menlo, monospace",
};

export const mobile = "@media (max-width: 640px)";
export const desktopRail = "@media (min-width: 980px)";

export const AdminMain = styled.main`
  min-height: 100dvh;
  background: ${token.bg};
  color: ${token.ink};
  font-family: ${token.sans};
`;

// Persistent 236px left navigation rail beside the alabaster workbench on
// desktop; stacks cleanly into a sticky top bar + content area below 980px.
export const AdminWorkbench = styled.div`
  min-height: 100dvh;
  display: block;

  ${desktopRail} {
    display: grid;
    grid-template-columns: 236px minmax(0, 1fr);
    align-items: start;
  }
`;

export const Container = styled.div`
  width: 100%;
  max-width: ${token.maxw};
  margin: 0 auto;
  padding: 28px 32px 64px;

  ${mobile} {
    padding: 20px 16px 48px;
  }
`;

export const Bar = styled.header`
  position: sticky;
  top: 0;
  z-index: 50;
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 16px;
  padding: 12px 20px;
  background: ${token.forest};
  color: ${token.forestText};
  border-bottom: 1px solid ${token.forestDeep};

  ${desktopRail} {
    height: 100dvh;
    flex-direction: column;
    flex-wrap: nowrap;
    align-items: stretch;
    justify-content: space-between;
    padding: 22px 16px 20px;
    border-bottom: none;
    border-right: 1px solid ${token.forestDeep};
  }
`;

export const Brand = styled.div`
  font-family: ${token.sans};
  font-weight: 700;
  font-size: 0.96rem;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: ${token.ink};
  display: flex;
  align-items: baseline;
  gap: 8px;

  small {
    font-family: ${token.mono};
    font-weight: 500;
    font-size: 0.68rem;
    text-transform: uppercase;
    letter-spacing: 0.1em;
    color: ${token.inkSoft};
  }
`;

export const PageTitle = styled.h1`
  font-family: ${token.sans};
  font-size: 1.55rem;
  font-weight: 600;
  letter-spacing: -0.025em;
  color: ${token.ink};
  margin: 0 0 4px;
`;

export const Subtle = styled.p`
  color: ${token.inkSoft};
  font-size: 0.88rem;
  margin: 0;
  line-height: 1.5;
`;

export const Card = styled.div`
  background: ${token.card};
  border: 1px solid ${token.line};
  border-radius: ${token.radius};
  box-shadow: ${token.shadowSm};
  padding: 20px 22px;
`;

export const Button = styled("button", {
  shouldForwardProp: (prop) => prop !== "variant",
})<{ variant?: "primary" | "ghost" | "danger" }>`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  font-family: ${token.sans};
  font-size: 0.86rem;
  font-weight: 600;
  padding: 8px 15px;
  border-radius: ${token.radius};
  border: 1px solid transparent;
  cursor: pointer;
  white-space: nowrap;
  transition: background 0.15s ease, border-color 0.15s ease, color 0.15s ease,
    box-shadow 0.15s ease;

  ${({ variant }) =>
    variant === "ghost"
      ? `
        background: ${token.card};
        color: ${token.ink};
        border-color: ${token.line};

        &:hover:not(:disabled) {
          background: ${token.sage};
          border-color: ${token.sageLine};
          color: ${token.forest};
        }
        &:active:not(:disabled) {
          background: #d7e3dc;
        }
      `
      : variant === "danger"
        ? `
          background: ${token.card};
          color: ${token.danger};
          border-color: ${token.dangerLine};

          &:hover:not(:disabled) {
            background: ${token.dangerBg};
            border-color: ${token.danger};
          }
          &:active:not(:disabled) {
            background: #f5dbd8;
          }
        `
        : `
          background: ${token.forest};
          color: ${token.forestText};
          border-color: ${token.forest};

          &:hover:not(:disabled) {
            background: ${token.forestHover};
            border-color: ${token.forestHover};
          }
          &:active:not(:disabled) {
            background: ${token.forestDeep};
          }
        `}

  &:focus-visible {
    outline: 2px solid ${token.forest};
    outline-offset: 2px;
  }

  &:disabled {
    opacity: 0.48;
    cursor: default;
  }
`;

export const ErrorText = styled.p`
  color: ${token.danger};
  font-size: 0.86rem;
  font-weight: 500;
  margin: 8px 0 0;
`;
