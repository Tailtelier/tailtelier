"use client";

import styled from "@emotion/styled";
import { Link } from "@/i18n/navigation";
import { home } from "@/lib/home-theme";

/** Styled primitives shared by the home page sections. */

export const HomeWrap = styled.div`
  width: 100%;
  max-width: ${home.maxw};
  margin: 0 auto;
  padding: 0 32px;

  @media (max-width: 640px) {
    padding: 0 20px;
  }
`;

export const HomeTitle = styled.h2<{ $onNight?: boolean }>`
  font-family: ${home.display};
  font-weight: 400;
  font-size: clamp(2rem, 3.4vw, 3rem);
  line-height: 1.08;
  letter-spacing: -0.01em;
  color: ${(p) => (p.$onNight ? home.onNight : home.ink)};
  text-wrap: balance;
`;

export const HomeLead = styled.p<{ $onNight?: boolean }>`
  font-family: ${home.sans};
  font-size: 1.08rem;
  line-height: 1.65;
  color: ${(p) => (p.$onNight ? home.onNightSoft : home.inkSoft)};
  max-width: 34em;
`;

export const PillLink = styled(Link, {
  shouldForwardProp: (prop) => prop !== "$variant",
})<{ $variant?: "dark" | "light" | "outline" }>`
  display: inline-flex;
  align-items: center;
  gap: 10px;
  height: 52px;
  padding: 0 28px;
  border-radius: 999px;
  font-family: ${home.sans};
  font-weight: 600;
  font-size: 0.98rem;
  white-space: nowrap;
  border: 1px solid transparent;
  transition: background 0.2s ease, color 0.2s ease, border-color 0.2s ease;

  ${(p) =>
    p.$variant === "light"
      ? `background: ${home.onNight}; color: ${home.ink};
         &:hover { background: #ffffff; }`
      : p.$variant === "outline"
        ? `background: transparent; color: ${home.ink}; border-color: rgba(43, 33, 25, 0.25);
           &:hover { border-color: ${home.ink}; }`
        : `background: ${home.ink}; color: ${home.onNight};
           &:hover { background: #3a2d23; }`}

  svg {
    transition: transform 0.3s ${home.ease};
  }

  &:hover svg {
    transform: translateX(3px);
  }

  &:focus-visible {
    outline: 2px solid ${home.clay};
    outline-offset: 3px;
  }
`;

export const TextLink = styled(Link)`
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-family: ${home.sans};
  font-weight: 600;
  font-size: 0.98rem;
  color: inherit;
  text-decoration: underline;
  text-decoration-thickness: 1px;
  text-underline-offset: 5px;
  text-decoration-color: currentColor;

  &:hover {
    text-decoration-thickness: 2px;
  }

  &:focus-visible {
    outline: 2px solid ${home.clay};
    outline-offset: 3px;
  }
`;
