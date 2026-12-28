"use client";

import styled from "@emotion/styled";
import { isOrderStatus, orderStatusLabel } from "../orders/status";

// Per-variant status colors driven by app-level CSS custom properties so the
// storefront and studio admin render native contrast in their own palettes.
const VARIANTS = {
  pending: {
    bg: "var(--status-pending-bg, #fdf3e2)",
    fg: "var(--status-pending-fg, #8a510c)",
    bd: "var(--status-pending-bd, #ebd2a7)",
  },
  confirmed: {
    bg: "var(--status-confirmed-bg, #e4ece7)",
    fg: "var(--status-confirmed-fg, #154032)",
    bd: "var(--status-confirmed-bd, #bed2c6)",
  },
  in_production: {
    bg: "var(--status-production-bg, #e5eef8)",
    fg: "var(--status-production-fg, #1b4372)",
    bd: "var(--status-production-bd, #bfd3ea)",
  },
  shipped: {
    bg: "var(--status-shipped-bg, #ece8f7)",
    fg: "var(--status-shipped-fg, #46327a)",
    bd: "var(--status-shipped-bd, #d0c6ea)",
  },
  delivered: {
    bg: "var(--status-delivered-bg, #e4ece7)",
    fg: "var(--status-delivered-fg, #154032)",
    bd: "var(--status-delivered-bd, #bed2c6)",
  },
  cancelled: {
    bg: "var(--status-cancelled-bg, #fae9e8)",
    fg: "var(--status-cancelled-fg, #8d2621)",
    bd: "var(--status-cancelled-bd, #ecc4c1)",
  },
  neutral: {
    bg: "var(--status-neutral-bg, var(--bg-soft, #f3f4f1))",
    fg: "var(--status-neutral-fg, var(--ink-soft, #52615a))",
    bd: "var(--status-neutral-bd, var(--line, #d4dbd5))",
  },
} as const;

type Variant = keyof typeof VARIANTS;

const Pill = styled("span", {
  shouldForwardProp: (prop) => prop !== "variant",
})<{ variant: Variant }>`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 5px 11px;
  border-radius: var(--status-radius, 4px);
  font-family: var(--sans, system-ui, sans-serif);
  font-size: 0.78rem;
  font-weight: 600;
  line-height: 1.25;
  letter-spacing: 0.02em;
  white-space: nowrap;
  border: 1px solid transparent;
  background: ${({ variant }) => VARIANTS[variant].bg};
  color: ${({ variant }) => VARIANTS[variant].fg};
  border-color: ${({ variant }) => VARIANTS[variant].bd};
`;

/**
 * Presentational status badge for an order. Decoupled from i18n so both the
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
