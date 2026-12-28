"use client";

import { useState } from "react";
import Link from "next/link";
import styled from "@emotion/styled";
import type { AdminAuditAction } from "@tailtelier/shared/db/schema";
import {
  AUDIT_ACTION_LABELS,
  AUDIT_ACTION_TONES,
  extractAuditDiffs,
  extractAuditMetadata,
  formatAuditTimestamp,
  readAuditOrderNumber,
  summarizeAuditLog,
  type AuditBadgeTone,
} from "@/lib/audit-format";
import { mobile, Subtle, token } from "./ui";

export type AuditTrailEntry = {
  id: string;
  actorEmail: string;
  action: AdminAuditAction;
  orderId: string | null;
  payload: Record<string, unknown>;
  ipAddress: string | null;
  createdAt: string;
};

// Semantic pill palette aligned with `@tailtelier/shared/ui/OrderStatusBadge`.
const BADGE_PALETTE: Record<
  AuditBadgeTone,
  { bg: string; fg: string; bd: string }
> = {
  blue: { bg: "#eaf0fb", fg: "#34508c", bd: "#cdddf4" },
  danger: { bg: "#f7e7e7", fg: "#8b3c3c", bd: "#eccaca" },
  purple: { bg: "#ece6f7", fg: "#553c8b", bd: "#d6c9ee" },
  green: { bg: "#e4f1e6", fg: "#2f6b3c", bd: "#c4e2c9" },
  amber: { bg: "#faf0dc", fg: token.goldDeep, bd: "#ecd8b4" },
  neutral: { bg: token.bgSoft, fg: token.inkSoft, bd: token.line },
};

const List = styled.div`
  display: flex;
  flex-direction: column;
  border-top: 1px solid ${token.line};
`;

const Item = styled.div`
  border-bottom: 1px solid ${token.line};
  padding: 12px 0;
`;

const RowHeader = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  min-width: 0;
`;

const RowMain = styled.div`
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px 10px;
  min-width: 0;
  flex: 1 1 auto;
`;

const OrderLink = styled(Link)`
  font-family: ${token.serif};
  font-size: 0.9rem;
  font-weight: 600;
  color: ${token.goldDeep};
  text-decoration: none;
  white-space: nowrap;
  border-radius: 4px;
  transition: color 0.15s ease;

  &:hover {
    text-decoration: underline;
    text-underline-offset: 3px;
    color: ${token.ink};
  }

  &:focus-visible {
    outline: 2px solid ${token.gold};
    outline-offset: 2px;
  }
`;

const OrderRefStatic = styled.span`
  font-family: ${token.serif};
  font-size: 0.9rem;
  font-weight: 600;
  color: ${token.inkSoft};
  white-space: nowrap;
`;

const ToggleButton = styled.button`
  flex: 1 1 200px;
  min-width: 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  background: transparent;
  border: none;
  border-radius: 6px;
  padding: 2px 0;
  margin: 0;
  text-align: left;
  font-family: ${token.sans};
  color: ${token.ink};
  cursor: pointer;

  &:hover span[data-summary="true"] {
    color: ${token.ink};
  }

  &:focus-visible {
    outline: 2px solid ${token.gold};
    outline-offset: 2px;
  }
`;

const ToggleLeft = styled.span`
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px 10px;
  min-width: 0;
`;

const ActionBadge = styled("span", {
  shouldForwardProp: (prop) => prop !== "tone",
})<{ tone: AuditBadgeTone }>`
  display: inline-flex;
  align-items: center;
  padding: 4px 11px;
  border-radius: 999px;
  font-size: 0.76rem;
  font-weight: 600;
  line-height: 1.2;
  letter-spacing: 0.02em;
  white-space: nowrap;
  border: 1px solid ${({ tone }) => BADGE_PALETTE[tone].bd};
  background: ${({ tone }) => BADGE_PALETTE[tone].bg};
  color: ${({ tone }) => BADGE_PALETTE[tone].fg};
`;

const SummaryText = styled.span`
  font-size: 0.88rem;
  color: ${token.inkSoft};
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  max-width: 440px;

  ${mobile} {
    max-width: 240px;
  }
`;

const RowRight = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 10px;
  flex-shrink: 0;
  font-size: 0.8rem;
  color: ${token.inkSoft};
`;

const ActorShort = styled.span`
  max-width: 180px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;

  ${mobile} {
    display: none;
  }
`;

const Timestamp = styled.time`
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
`;

const Chevron = styled("span", {
  shouldForwardProp: (prop) => prop !== "open",
})<{ open: boolean }>`
  display: inline-block;
  font-size: 1rem;
  line-height: 1;
  transition: transform 0.15s ease;
  transform: ${({ open }) => (open ? "rotate(90deg)" : "none")};

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`;

const DetailPanel = styled.div`
  margin-top: 10px;
  padding: 14px 16px;
  border-radius: 12px;
  background: ${token.bgSoft};
  border: 1px solid ${token.line};
  display: flex;
  flex-direction: column;
  gap: 12px;
`;

const DiffGrid = styled.div`
  display: flex;
  flex-direction: column;
  gap: 8px;
`;

const DiffRow = styled.div`
  display: grid;
  grid-template-columns: 140px minmax(0, 1fr) auto minmax(0, 1fr);
  align-items: center;
  gap: 8px 10px;
  font-size: 0.82rem;

  ${mobile} {
    grid-template-columns: 1fr;
    gap: 4px;
  }
`;

const DiffField = styled.span`
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 0.78rem;
  color: ${token.inkSoft};
`;

const DiffValue = styled("span", {
  shouldForwardProp: (prop) => prop !== "kind",
})<{ kind: "before" | "after" }>`
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 0.78rem;
  padding: 4px 8px;
  border-radius: 8px;
  border: 1px solid ${token.line};
  background: ${token.card};
  color: ${({ kind }) => (kind === "before" ? token.inkSoft : token.ink)};
  text-decoration: ${({ kind }) => (kind === "before" ? "line-through" : "none")};
  font-weight: ${({ kind }) => (kind === "after" ? 600 : 400)};
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

const DiffArrow = styled.span`
  color: ${token.inkSoft};
  font-size: 0.82rem;

  ${mobile} {
    display: none;
  }
`;

const MetaRow = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 6px 18px;
  font-size: 0.82rem;
  color: ${token.inkSoft};

  strong {
    color: ${token.ink};
    font-weight: 600;
  }
`;

const RawPre = styled.pre`
  margin: 0;
  padding: 10px 12px;
  border-radius: 10px;
  border: 1px solid ${token.line};
  background: ${token.card};
  color: ${token.ink};
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 0.76rem;
  line-height: 1.5;
  overflow-x: auto;
`;

const FooterBar = styled.div`
  padding-top: 10px;
  border-top: 1px solid ${token.line};
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px 16px;
  font-size: 0.78rem;
  color: ${token.inkSoft};
`;

const FooterMeta = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px 14px;

  strong {
    color: ${token.ink};
    font-weight: 600;
  }

  code {
    font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
    font-size: 0.76rem;
  }
`;

const JsonButton = styled.button`
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 0.75rem;
  font-weight: 600;
  padding: 4px 10px;
  border-radius: 999px;
  border: 1px solid ${token.line};
  background: ${token.card};
  color: ${token.ink};
  cursor: pointer;
  transition: border-color 0.15s ease, background 0.15s ease;

  &:hover {
    border-color: ${token.gold};
    background: ${token.bgSoft};
  }

  &:focus-visible {
    outline: 2px solid ${token.gold};
    outline-offset: 2px;
  }
`;

export function AuditTrailList({
  entries,
  showOrderLink = false,
  emptyMessage = "No audit events recorded yet.",
}: {
  entries: AuditTrailEntry[];
  /** Show the order number (linking to `/orders/[id]` when available). */
  showOrderLink?: boolean;
  emptyMessage?: string;
}) {
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [rawJsonId, setRawJsonId] = useState<string | null>(null);

  if (entries.length === 0) {
    return <Subtle>{emptyMessage}</Subtle>;
  }

  return (
    <List>
      {entries.map((entry) => {
        const isOpen = expandedId === entry.id;
        const showRawJson = rawJsonId === entry.id;
        const label = AUDIT_ACTION_LABELS[entry.action] ?? entry.action;
        const tone = AUDIT_ACTION_TONES[entry.action] ?? "neutral";
        const summary = summarizeAuditLog(entry.action, entry.payload);
        const orderNumber = readAuditOrderNumber(entry.payload);
        const diffs = extractAuditDiffs(entry.payload);
        const meta = extractAuditMetadata(entry.action, entry.payload);

        return (
          <Item key={entry.id}>
            <RowHeader>
              <RowMain>
                {showOrderLink && (orderNumber || entry.orderId) && (
                  entry.orderId ? (
                    <OrderLink href={`/orders/${entry.orderId}`}>
                      {orderNumber ?? entry.orderId.slice(0, 8)}
                    </OrderLink>
                  ) : (
                    <OrderRefStatic>{orderNumber}</OrderRefStatic>
                  )
                )}
                <ToggleButton
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => {
                    setExpandedId((prev) => (prev === entry.id ? null : entry.id));
                    setRawJsonId(null);
                  }}
                >
                  <ToggleLeft>
                    <ActionBadge tone={tone}>{label}</ActionBadge>
                    <SummaryText data-summary="true" title={summary}>
                      {summary}
                    </SummaryText>
                  </ToggleLeft>
                  <RowRight>
                    <ActorShort title={entry.actorEmail}>
                      {entry.actorEmail}
                    </ActorShort>
                    <Timestamp dateTime={entry.createdAt} title={entry.createdAt}>
                      {formatAuditTimestamp(entry.createdAt)}
                    </Timestamp>
                    <Chevron open={isOpen} aria-hidden="true">
                      ›
                    </Chevron>
                  </RowRight>
                </ToggleButton>
              </RowMain>
            </RowHeader>

            {isOpen && (
              <DetailPanel>
                {showRawJson ? (
                  <RawPre>{JSON.stringify(entry.payload, null, 2)}</RawPre>
                ) : (
                  <>
                    {diffs.length > 0 && (
                      <DiffGrid>
                        {diffs.map((d) => (
                          <DiffRow key={d.field}>
                            <DiffField>{d.field}</DiffField>
                            <DiffValue kind="before" title={d.before}>
                              {d.before}
                            </DiffValue>
                            <DiffArrow aria-hidden="true">→</DiffArrow>
                            <DiffValue kind="after" title={d.after}>
                              {d.after}
                            </DiffValue>
                          </DiffRow>
                        ))}
                      </DiffGrid>
                    )}
                    {meta.length > 0 && (
                      <MetaRow>
                        {meta.map((m) => (
                          <span key={m.label}>
                            {m.label}: <strong>{m.value}</strong>
                          </span>
                        ))}
                      </MetaRow>
                    )}
                    {diffs.length === 0 && meta.length === 0 && (
                      <Subtle>No structured change details recorded.</Subtle>
                    )}
                  </>
                )}

                <FooterBar>
                  <FooterMeta>
                    <span>
                      Actor: <strong>{entry.actorEmail}</strong>
                    </span>
                    <span>
                      IP: <code>{entry.ipAddress ?? "unavailable"}</code>
                    </span>
                    <span>
                      Time: <code>{entry.createdAt}</code>
                    </span>
                  </FooterMeta>
                  <JsonButton
                    type="button"
                    onClick={() =>
                      setRawJsonId((prev) =>
                        prev === entry.id ? null : entry.id
                      )
                    }
                  >
                    {showRawJson ? "Show diff" : "Raw JSON"}
                  </JsonButton>
                </FooterBar>
              </DetailPanel>
            )}
          </Item>
        );
      })}
    </List>
  );
}
