"use client";

import styled from "@emotion/styled";
import { useTranslations } from "next-intl";
import {
  useAtelierShowcase,
  type MetalKey,
} from "@/components/context/AtelierShowcaseContext";
import { salon } from "./salonTokens";

const ToggleGroup = styled("div", {
  shouldForwardProp: (prop) => prop !== "$compact",
})<{ $compact?: boolean }>`
  display: inline-flex;
  align-items: center;
  background: ${salon.bg};
  border: 1px solid ${salon.lineStrong};
  border-radius: 999px;
  padding: ${(p) => (p.$compact ? "2px" : "3px")};
  gap: 2px;
  flex-shrink: 0;
`;

const ToggleBtn = styled("button", {
  shouldForwardProp: (prop) => prop !== "$active" && prop !== "$compact",
})<{ $active: boolean; $compact?: boolean }>`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  border: 1px solid ${(p) => (p.$active ? salon.lineStrong : "transparent")};
  border-radius: 999px;
  padding: ${(p) => (p.$compact ? "5px 11px" : "6px 14px")};
  background: ${(p) => (p.$active ? salon.bgElevated : "transparent")};
  box-shadow: ${(p) =>
    p.$active ? "0 1px 4px rgba(43, 38, 32, 0.09)" : "none"};
  color: ${(p) => (p.$active ? salon.ink : salon.inkSoft)};
  font-family: ${salon.sans};
  font-size: ${(p) => (p.$compact ? "0.75rem" : "0.79rem")};
  font-weight: ${(p) => (p.$active ? 600 : 400)};
  letter-spacing: 0.005em;
  cursor: pointer;
  white-space: nowrap;
  transition: background 0.18s ease, color 0.18s ease, border-color 0.18s ease,
    box-shadow 0.18s ease;

  &:hover {
    color: ${salon.ink};
  }

  &:focus-visible {
    outline: 2px solid ${salon.accent};
    outline-offset: 2px;
  }

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`;

const Swatch = styled("span", {
  shouldForwardProp: (prop) => prop !== "$metal",
})<{ $metal: MetalKey }>`
  width: 8px;
  height: 8px;
  border-radius: 50%;
  flex-shrink: 0;
  background: ${(p) =>
    p.$metal === "brass"
      ? `linear-gradient(135deg, ${salon.espressoGold} 0%, ${salon.gold} 55%, ${salon.accent} 100%)`
      : `linear-gradient(135deg, ${salon.bgElevated} 0%, ${salon.steel} 62%, ${salon.inkSoft} 100%)`};
  box-shadow: inset 0 0 0 1px rgba(43, 38, 32, 0.18);
`;

export function AtelierMetalToggle({
  compact = false,
  onChange,
}: {
  compact?: boolean;
  onChange?: (metal: MetalKey) => void;
}) {
  const t = useTranslations("hero.dock");
  const { metal, setMetal } = useAtelierShowcase();

  function select(next: MetalKey) {
    setMetal(next);
    onChange?.(next);
  }

  return (
    <ToggleGroup
      $compact={compact}
      role="group"
      aria-label={t("metalAria")}
    >
      <ToggleBtn
        type="button"
        $active={metal === "steel"}
        $compact={compact}
        aria-pressed={metal === "steel"}
        onClick={() => select("steel")}
      >
        <Swatch $metal="steel" aria-hidden="true" />
        <span>{t("steel")}</span>
      </ToggleBtn>
      <ToggleBtn
        type="button"
        $active={metal === "brass"}
        $compact={compact}
        aria-pressed={metal === "brass"}
        onClick={() => select("brass")}
      >
        <Swatch $metal="brass" aria-hidden="true" />
        <span>{t("brass")}</span>
      </ToggleBtn>
    </ToggleGroup>
  );
}
