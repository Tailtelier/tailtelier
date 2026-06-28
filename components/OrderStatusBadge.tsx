"use client";

import styled from "@emotion/styled";
import { useTranslations } from "next-intl";
import { isOrderStatus } from "@/lib/orders/status";

// Per-variant pill colors. Known lifecycle states get a dedicated palette;
// anything unrecognised falls back to "neutral". Values reuse the global design
// tokens (the `:root` custom properties) where one fits.
const VARIANTS = {
  pending: { bg: "#faf0dc", fg: "var(--gold-deep)", bd: "#ecd8b4" },
  confirmed: { bg: "#e4f1e6", fg: "#2f6b3c", bd: "#c4e2c9" },
  in_production: { bg: "#eaf0fb", fg: "#34508c", bd: "#cdddf4" },
  shipped: { bg: "#ece6f7", fg: "#553c8b", bd: "#d6c9ee" },
  delivered: { bg: "#e4f1e6", fg: "#2f6b3c", bd: "#c4e2c9" },
  cancelled: { bg: "#f7e7e7", fg: "#8b3c3c", bd: "#eccaca" },
  neutral: { bg: "var(--bg)", fg: "var(--ink-soft)", bd: "var(--line)" },
} as const;

type Variant = keyof typeof VARIANTS;

const Pill = styled.span<{ variant: Variant }>`
  display: inline-flex;
  align-items: center;
  padding: 8px 16px;
  border-radius: 999px;
  font-size: 0.82rem;
  font-weight: 600;
  letter-spacing: 0.02em;
  white-space: nowrap;
  border: 1px solid transparent;
  background: ${({ variant }) => VARIANTS[variant].bg};
  color: ${({ variant }) => VARIANTS[variant].fg};
  border-color: ${({ variant }) => VARIANTS[variant].bd};
`;

// Presentational status pill for an order. Self-contained styling (per the
// project convention); labels come from the shared status module so they stay
// in sync. `data-status` exposes the resolved variant for tests and styling
// hooks without leaking layout concerns into this component.
export function OrderStatusBadge({ status }: { status: string }) {
  const t = useTranslations("OrderStatus");
  const known = isOrderStatus(status);
  const variant: Variant = known ? status : "neutral";
  // Known lifecycle states resolve to a translated label; an unrecognised
  // status has no catalog entry, so we render the raw value as-is.
  const label = known ? t(status) : status;
  return (
    <Pill variant={variant} data-status={variant}>
      {label}
    </Pill>
  );
}
