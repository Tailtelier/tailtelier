"use client";

import styled from "@emotion/styled";
import { token } from "./ui";

const STAGES = [
  { key: "pending", code: "01", label: "Pending" },
  { key: "confirmed", code: "02", label: "Confirmed" },
  { key: "in_production", code: "03", label: "Crafting" },
  { key: "shipped", code: "04", label: "Shipped" },
  { key: "delivered", code: "05", label: "Delivered" },
] as const;

const STAGE_INDEX: Record<string, number> = {
  pending: 0,
  confirmed: 1,
  in_production: 2,
  shipped: 3,
  delivered: 4,
};

const CompactTrack = styled.div`
  display: inline-flex;
  align-items: center;
  gap: 0;
  vertical-align: middle;
`;

const CompactNode = styled("span", {
  shouldForwardProp: (prop) => prop !== "state",
})<{ state: "done" | "current" | "awaiting" | "upcoming" | "cancelled" }>`
  width: 9px;
  height: 9px;
  border-radius: 50%;
  flex-shrink: 0;
  box-sizing: border-box;
  border: 1.5px solid
    ${({ state }) => {
      if (state === "awaiting") return token.ochre;
      if (state === "done" || state === "current") return token.forest;
      if (state === "cancelled") return token.danger;
      return token.lineStrong;
    }};
  background: ${({ state }) => {
    if (state === "awaiting") return token.ochre;
    if (state === "done" || state === "current") return token.forest;
    if (state === "cancelled") return token.dangerBg;
    return token.card;
  }};
  box-shadow: ${({ state }) =>
    state === "awaiting"
      ? "0 0 0 3px rgba(192, 108, 30, 0.22)"
      : state === "current"
        ? "0 0 0 3px rgba(21, 40, 34, 0.14)"
        : "none"};
`;

const CompactConnector = styled("span", {
  shouldForwardProp: (prop) => prop !== "filled" && prop !== "cancelled",
})<{ filled: boolean; cancelled: boolean }>`
  width: 14px;
  height: 1.5px;
  background: ${({ filled, cancelled }) =>
    cancelled
      ? token.dangerLine
      : filled
        ? token.forest
        : token.line};
`;

const ExpandedRail = styled.ol`
  list-style: none;
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 0;
  padding: 14px 16px;
  margin-top: 16px;
  background: ${token.card};
  border: 1px solid ${token.line};
  border-radius: ${token.radius};

  @media (max-width: 720px) {
    grid-template-columns: 1fr;
    gap: 10px;
  }
`;

const ExpandedItem = styled.li`
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding-right: 12px;

  &:not(:last-child)::after {
    content: "";
    position: absolute;
    top: 7px;
    left: 20px;
    right: 6px;
    height: 1.5px;
    background: ${token.line};
  }

  &[data-filled="true"]:not(:last-child)::after {
    background: ${token.forest};
  }

  &[data-cancelled="true"]:not(:last-child)::after {
    background: ${token.dangerLine};
  }

  @media (max-width: 720px) {
    flex-direction: row;
    align-items: center;
    gap: 10px;
    padding-right: 0;

    &:not(:last-child)::after {
      display: none;
    }
  }
`;

const ExpandedDot = styled("span", {
  shouldForwardProp: (prop) => prop !== "state",
})<{ state: "done" | "current" | "awaiting" | "upcoming" | "cancelled" }>`
  position: relative;
  z-index: 1;
  width: 14px;
  height: 14px;
  border-radius: 50%;
  flex-shrink: 0;
  box-sizing: border-box;
  border: 2px solid
    ${({ state }) => {
      if (state === "awaiting") return token.ochre;
      if (state === "done" || state === "current") return token.forest;
      if (state === "cancelled") return token.danger;
      return token.lineStrong;
    }};
  background: ${({ state }) => {
    if (state === "awaiting") return token.ochre;
    if (state === "done" || state === "current") return token.forest;
    if (state === "cancelled") return token.dangerBg;
    return token.card;
  }};
  box-shadow: ${({ state }) =>
    state === "awaiting"
      ? "0 0 0 4px rgba(192, 108, 30, 0.2)"
      : state === "current"
        ? "0 0 0 4px rgba(21, 40, 34, 0.14)"
        : "none"};
`;

const ExpandedMeta = styled.div`
  display: flex;
  align-items: baseline;
  gap: 5px;
  margin-top: 2px;

  @media (max-width: 720px) {
    margin-top: 0;
  }
`;

const StageCode = styled.span`
  font-family: ${token.mono};
  font-size: 0.7rem;
  color: ${token.inkMuted};
  font-variant-numeric: tabular-nums;
`;

const StageLabel = styled("span", {
  shouldForwardProp: (prop) => prop !== "emphasis",
})<{ emphasis: "active" | "awaiting" | "done" | "muted" }>`
  font-size: 0.8rem;
  font-weight: ${({ emphasis }) =>
    emphasis === "active" || emphasis === "awaiting" ? 600 : 500};
  color: ${({ emphasis }) => {
    if (emphasis === "awaiting") return token.ochreInk;
    if (emphasis === "active" || emphasis === "done") return token.ink;
    return token.inkMuted;
  }};
`;

const LegendStrip = styled.div`
  display: inline-flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px 12px;
  font-family: ${token.mono};
  font-size: 0.72rem;
  color: ${token.inkSoft};
  background: ${token.card};
  border: 1px solid ${token.line};
  border-radius: ${token.radiusSm};
  padding: 5px 10px;
`;

const LegendStep = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 5px;
  white-space: nowrap;
`;

const LegendDot = styled("span", {
  shouldForwardProp: (prop) => prop !== "tone",
})<{ tone: "ochre" | "forest" | "muted" }>`
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: ${({ tone }) =>
    tone === "ochre"
      ? token.ochre
      : tone === "forest"
        ? token.forest
        : token.lineStrong};
`;

function resolveNodeState(
  status: string,
  index: number
): "done" | "current" | "awaiting" | "upcoming" | "cancelled" {
  if (status === "cancelled") return "cancelled";
  const activeIdx = STAGE_INDEX[status] ?? -1;
  if (activeIdx < 0) return "upcoming";
  if (status === "pending" && index === 0) return "awaiting";
  if (index < activeIdx) return "done";
  if (index === activeIdx) return "current";
  return "upcoming";
}

/**
 * Inline 5-node fulfillment progress rail tracking an order across
 * Pending → Confirmed → Crafting → Shipped → Delivered.
 * Highlights node 01 in calibrated ochre when an order awaits proof sign-off.
 */
export function FulfillmentRail({
  status,
  variant = "compact",
}: {
  status: string;
  variant?: "compact" | "expanded";
}) {
  const activeIdx = STAGE_INDEX[status] ?? -1;
  const cancelled = status === "cancelled";

  if (variant === "expanded") {
    return (
      <ExpandedRail aria-label="Order lifecycle progress">
        {STAGES.map((stage, idx) => {
          const state = resolveNodeState(status, idx);
          const filled = !cancelled && activeIdx > idx;
          const emphasis =
            state === "awaiting"
              ? "awaiting"
              : state === "current"
                ? "active"
                : state === "done"
                  ? "done"
                  : "muted";
          return (
            <ExpandedItem
              key={stage.key}
              data-filled={filled ? "true" : "false"}
              data-cancelled={cancelled ? "true" : "false"}
              aria-current={
                state === "current" || state === "awaiting" ? "step" : undefined
              }
            >
              <ExpandedDot state={state} aria-hidden="true" />
              <ExpandedMeta>
                <StageCode>{stage.code}</StageCode>
                <StageLabel emphasis={emphasis}>{stage.label}</StageLabel>
              </ExpandedMeta>
            </ExpandedItem>
          );
        })}
      </ExpandedRail>
    );
  }

  return (
    <CompactTrack
      role="img"
      aria-label={
        cancelled
          ? "Cancelled order"
          : activeIdx >= 0
            ? `Stage ${activeIdx + 1} of 5: ${STAGES[activeIdx].label}`
            : `Order status: ${status}`
      }
    >
      {STAGES.map((stage, idx) => {
        const state = resolveNodeState(status, idx);
        const filled = !cancelled && activeIdx > idx;
        return (
          <span
            key={stage.key}
            style={{ display: "inline-flex", alignItems: "center" }}
          >
            <CompactNode state={state} title={`${stage.code} ${stage.label}`} />
            {idx < STAGES.length - 1 && (
              <CompactConnector filled={filled} cancelled={cancelled} />
            )}
          </span>
        );
      })}
    </CompactTrack>
  );
}

/**
 * Compact header legend documenting the five lifecycle nodes rendered inside
 * each row of the Orders Ledger.
 */
export function FulfillmentLegend() {
  return (
    <LegendStrip aria-label="Fulfillment rail legend">
      <LegendStep>
        <LegendDot tone="ochre" aria-hidden="true" />
        01 Pending proof
      </LegendStep>
      <LegendStep>
        <LegendDot tone="forest" aria-hidden="true" />
        02 Confirmed → 03 Crafting → 04 Shipped → 05 Delivered
      </LegendStep>
    </LegendStrip>
  );
}
