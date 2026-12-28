"use client";

import styled from "@emotion/styled";
import { isOrderStatus, orderStatusLabel } from "../orders/status";

// Per-variant pill colors. Known lifecycle states get a dedicated palette;
// anything unrecognised falls back to "neutral". Values reuse the global design
// tokens (the `:root` custom properties) where one fits.
const VARIANTS = {
  pending: { bg: "#faf0dc", fg: "var(--gold-deep, #8a6d3f)", bd: "#ecd8b4" },
  confirmed: { bg: "#e4f1e6", fg: "#2f6b3c", bd: "#c4e2c9" },
  in_production: { bg: "#eaf0fb", fg: "#34508c", bd: "#cdddf4" },
  shipped: { bg: "#ece6f7", fg: "#553c8b", bd: "#d6c9ee" },
  delivered: { bg: "#e4f1e6", fg: "#2f6b3c", bd: "#c4e2c9" },
  cancelled: { bg: "#f7e7e7", fg: "#8b3c3c", bd: "#eccaca" },
  neutral: {
    bg: "var(--bg, #f7f3ec)",
    fg: "var(--ink-soft, #6b6256)",
    bd: "var(--line, #e6ddcf)",
  },
} as const;

type Variant = keyof typeof VARIANTS;

const Pill = styled("span", {
  shouldForwardProp: (prop) => prop !== "variant",
})<{ variant: Variant }>`
  display: inline-flex;
  align-items: center;
  padding: 8px 16px;
  border-radius: 999px;
  font-size: 0.82rem;
  font-weight: 600;
  line-height: 1.2;
  letter-spacing: 0.02em;
  white-space: nowrap;
  border: 1px solid transparent;
  background: ${({ variant }) => VARIANTS[variant].bg};
  color: ${({ variant }) => VARIANTS[variant].fg};
  border-color: ${({ variant }) => VARIANTS[variant].bd};
`;

/**
 * Presentational status pill for an order. Decoupled from i18n so both the
 * English-only studio admin app and the localized storefront can share one
 * visual implementation: pass `label` for localized copy, or omit it to use the
 * canonical English label from `orderStatusLabel`.
 */
export function OrderStatusBadge({
  status,
  label,
}: {
  status: string;
  label?: string;
}) {
  const known = isOrderStatus(status);
  const variant: Variant = known ? status : "neutral";
  const resolvedLabel = label ?? (known ? orderStatusLabel(status) : status);
  return (
    <Pill variant={variant} data-status={variant}>
      {resolvedLabel}
    </Pill>
  );
}
