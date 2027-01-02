"use client";

import styled from "@emotion/styled";
import { useTranslations } from "next-intl";
import {
  useMetalPreference,
  type MetalKey,
} from "@/components/context/MetalPreferenceContext";
import { salon } from "@/components/salonTokens";

const Group = styled("div", {
  shouldForwardProp: (prop) => prop !== "$compact",
})<{ $compact?: boolean }>`
  display: inline-flex;
  align-items: center;
  padding: 3px;
  border-radius: 999px;
  background: rgba(255, 253, 249, 0.88);
  backdrop-filter: blur(12px);
  border: 1px solid ${salon.lineStrong};
  box-shadow: 0 2px 10px -6px rgba(43, 38, 32, 0.16);
  flex-shrink: 0;
  max-width: 100%;
`;

const ToggleBtn = styled("button", {
  shouldForwardProp: (prop) => prop !== "$active" && prop !== "$compact",
})<{ $active: boolean; $compact?: boolean }>`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  border: 0;
  border-radius: 999px;
  padding: ${(p) => (p.$compact ? "6px 11px" : "7px 14px")};
  background: ${(p) => (p.$active ? salon.ink : "transparent")};
  color: ${(p) => (p.$active ? salon.bgElevated : salon.inkSoft)};
  font-family: ${salon.sans};
  font-size: ${(p) => (p.$compact ? "0.75rem" : "0.78rem")};
  font-weight: ${(p) => (p.$active ? 600 : 500)};
  letter-spacing: 0.01em;
  line-height: 1.2;
  white-space: nowrap;
  cursor: pointer;
  transition: background 0.2s ease, color 0.2s ease;

  &:hover {
    color: ${(p) => (p.$active ? salon.bgElevated : salon.ink)};
  }

  &:focus-visible {
    outline: 2px solid ${salon.accent};
    outline-offset: 2px;
  }

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`;

export const MetalSwatch = styled("span", {
  shouldForwardProp: (prop) => prop !== "$metal" && prop !== "$inverted",
})<{ $metal: MetalKey; $inverted?: boolean }>`
  width: 8px;
  height: 8px;
  border-radius: 50%;
  flex-shrink: 0;
  background: ${(p) =>
    p.$metal === "brass"
      ? `linear-gradient(135deg, #ead6a6 0%, ${salon.brass} 75%, #8a6d3f 100%)`
      : `linear-gradient(135deg, #eef1f4 0%, ${salon.steel} 75%, #6e767b 100%)`};
  box-shadow: ${(p) =>
    p.$inverted
      ? "inset 0 0 0 1px rgba(255, 253, 249, 0.36)"
      : "inset 0 0 0 1px rgba(43, 38, 32, 0.24)"};
`;

export function MetalToggle({
  compact = false,
  onChange,
  ariaLabel,
}: {
  compact?: boolean;
  onChange?: (metal: MetalKey) => void;
  ariaLabel?: string;
}) {
  const t = useTranslations("hero.dock");
  const { metal, setMetal } = useMetalPreference();

  const handleSelect = (next: MetalKey) => {
    setMetal(next);
    onChange?.(next);
  };

  return (
    <Group role="group" aria-label={ariaLabel ?? t("metalAria")} $compact={compact}>
      <ToggleBtn
        type="button"
        $active={metal === "steel"}
        $compact={compact}
        aria-pressed={metal === "steel"}
        onClick={() => handleSelect("steel")}
      >
        <MetalSwatch $metal="steel" $inverted={metal === "steel"} aria-hidden="true" />
        <span>{t("steel")}</span>
      </ToggleBtn>
      <ToggleBtn
        type="button"
        $active={metal === "brass"}
        $compact={compact}
        aria-pressed={metal === "brass"}
        onClick={() => handleSelect("brass")}
      >
        <MetalSwatch $metal="brass" $inverted={metal === "brass"} aria-hidden="true" />
        <span>{t("brass")}</span>
      </ToggleBtn>
    </Group>
  );
}
