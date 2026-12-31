"use client";

import styled from "@emotion/styled";
import { salon } from "@/components/salonTokens";

type TickTone = "light" | "dark" | "gold";

const TONE_COLOR: Record<TickTone, string> = {
  light: salon.lineStrong,
  gold: salon.gold,
  dark: "rgba(212, 183, 134, 0.48)",
};

const TicksLayer = styled.span`
  position: absolute;
  inset: 0;
  pointer-events: none;
  z-index: 4;
`;

const Tick = styled("span", {
  shouldForwardProp: (prop) =>
    prop !== "$corner" && prop !== "$size" && prop !== "$inset" && prop !== "$color",
})<{
  $corner: "tl" | "tr" | "bl" | "br";
  $size: number;
  $inset: number;
  $color: string;
}>`
  position: absolute;
  width: ${(p) => p.$size}px;
  height: ${(p) => p.$size}px;
  border-color: ${(p) => p.$color};
  border-style: solid;
  border-width: 0;

  ${(p) =>
    p.$corner === "tl"
      ? `top: ${p.$inset}px; left: ${p.$inset}px; border-top-width: 1px; border-left-width: 1px;`
      : p.$corner === "tr"
        ? `top: ${p.$inset}px; right: ${p.$inset}px; border-top-width: 1px; border-right-width: 1px;`
        : p.$corner === "bl"
          ? `bottom: ${p.$inset}px; left: ${p.$inset}px; border-bottom-width: 1px; border-left-width: 1px;`
          : `bottom: ${p.$inset}px; right: ${p.$inset}px; border-bottom-width: 1px; border-right-width: 1px;`}
`;

/**
 * Subtle 1px hairline corner registration ticks for proofing blueprint overlays,
 * floating atelier cards, and technical studio plates.
 */
export function CornerTicks({
  tone = "light",
  size = 9,
  inset = 7,
}: {
  tone?: TickTone;
  size?: number;
  inset?: number;
}) {
  const color = TONE_COLOR[tone];
  return (
    <TicksLayer aria-hidden="true">
      <Tick $corner="tl" $size={size} $inset={inset} $color={color} />
      <Tick $corner="tr" $size={size} $inset={inset} $color={color} />
      <Tick $corner="bl" $size={size} $inset={inset} $color={color} />
      <Tick $corner="br" $size={size} $inset={inset} $color={color} />
    </TicksLayer>
  );
}
