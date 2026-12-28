import type { AdminAuditAction } from "@tailtelier/shared/db/schema";

export const AUDIT_ACTION_LABELS: Record<AdminAuditAction, string> = {
  status_updated: "Status updated",
  order_cancelled: "Order cancelled",
  refund_issued: "Refund issued",
  tracking_updated: "Tracking updated",
  confirmation_resent: "Confirmation resent",
  message_sent: "Message sent",
};

export type AuditBadgeTone =
  | "blue"
  | "danger"
  | "purple"
  | "green"
  | "amber"
  | "neutral";

export const AUDIT_ACTION_TONES: Record<AdminAuditAction, AuditBadgeTone> = {
  status_updated: "blue",
  order_cancelled: "danger",
  refund_issued: "danger",
  tracking_updated: "purple",
  confirmation_resent: "green",
  message_sent: "amber",
};

export type AuditFieldDiff = {
  field: string;
  before: string;
  after: string;
};

export type AuditMetaItem = {
  label: string;
  value: string;
};

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function asString(value: unknown): string | null {
  return typeof value === "string" && value.length > 0 ? value : null;
}

function asNumber(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function asBoolean(value: unknown): boolean | null {
  return typeof value === "boolean" ? value : null;
}

export function formatAuditValue(value: unknown): string {
  if (value === null || value === undefined) return "null";
  if (typeof value === "string") return value;
  if (typeof value === "number" || typeof value === "boolean") {
    return String(value);
  }
  try {
    return JSON.stringify(value);
  } catch {
    return String(value);
  }
}

export function formatAuditMoney(
  amount: number | null,
  currency: string | null
): string | null {
  if (amount == null) return null;
  const value = (amount / 100).toFixed(2);
  return currency ? `$${value} ${currency.toUpperCase()}` : `$${value}`;
}

export function shortenTrackingUrl(url: string): string {
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.replace(/^www\./, "");
    const suffix = `${parsed.pathname}${parsed.search}`;
    if (suffix.length <= 20) return `${host}${suffix === "/" ? "" : suffix}`;
    return `${host}/…${suffix.slice(-10)}`;
  } catch {
    return url.length > 32 ? `${url.slice(0, 29)}…` : url;
  }
}

export function readAuditOrderNumber(
  payload: Record<string, unknown>
): string | null {
  return asString(payload.orderNumber);
}

export function extractAuditDiffs(
  payload: Record<string, unknown>
): AuditFieldDiff[] {
  const before = payload.before;
  const after = payload.after;
  if (!isPlainRecord(before) || !isPlainRecord(after)) return [];

  const keys = Array.from(
    new Set([...Object.keys(before), ...Object.keys(after)])
  );
  return keys.map((field) => ({
    field,
    before: formatAuditValue(before[field]),
    after: formatAuditValue(after[field]),
  }));
}

export function extractAuditMetadata(
  action: AdminAuditAction,
  payload: Record<string, unknown>
): AuditMetaItem[] {
  const items: AuditMetaItem[] = [];

  if (action === "order_cancelled") {
    const requested = asBoolean(payload.refundRequested);
    if (requested !== null) {
      items.push({
        label: "Refund requested",
        value: requested ? "Yes" : "No",
      });
    }
  } else if (action === "refund_issued") {
    const money = formatAuditMoney(
      asNumber(payload.amountTotal),
      asString(payload.currency)
    );
    if (money) items.push({ label: "Amount", value: money });

    const refundId = asString(payload.stripeRefundId);
    const recorded = asBoolean(payload.recordedOnOrder);
    if (refundId && recorded === false) {
      items.push({ label: "Stripe refund", value: refundId });
    }
    if (recorded !== null) {
      items.push({
        label: "Recorded on order",
        value: recorded ? "Yes" : "No — check Stripe",
      });
    }
  } else if (action === "confirmation_resent") {
    const to = asString(payload.to);
    if (to) items.push({ label: "Recipient", value: to });
  } else if (action === "message_sent") {
    const messageId = asString(payload.messageId);
    const bodyLength = asNumber(payload.bodyLength);
    const hasPhoto = asBoolean(payload.hasPhoto);
    const photo = asString(payload.photo);
    if (messageId) items.push({ label: "Message ID", value: messageId });
    if (bodyLength !== null) {
      items.push({ label: "Body length", value: `${bodyLength} chars` });
    }
    if (photo) {
      items.push({ label: "Photo", value: photo });
    } else if (hasPhoto) {
      items.push({ label: "Photo", value: "Attached" });
    }
  }

  return items;
}

export function summarizeAuditLog(
  action: AdminAuditAction,
  payload: Record<string, unknown>
): string {
  const before = isPlainRecord(payload.before) ? payload.before : null;
  const after = isPlainRecord(payload.after) ? payload.after : null;

  switch (action) {
    case "status_updated": {
      const from = before ? asString(before.status) : null;
      const to = after ? asString(after.status) : null;
      const transition = from && to ? `${from} → ${to}` : "Status changed";
      const tracking = after ? asString(after.trackingUrl) : null;
      return tracking ? `${transition} · tracking set` : transition;
    }
    case "order_cancelled": {
      const from = before ? asString(before.status) : null;
      const to = after ? asString(after.status) : "cancelled";
      const transition = from ? `${from} → ${to}` : "Order cancelled";
      const refundRequested = asBoolean(payload.refundRequested);
      if (refundRequested === true) return `${transition} · refund requested`;
      if (refundRequested === false) return `${transition} · no refund`;
      return transition;
    }
    case "refund_issued": {
      const money = formatAuditMoney(
        asNumber(payload.amountTotal),
        asString(payload.currency)
      );
      const refundId = asString(payload.stripeRefundId);
      const recorded = asBoolean(payload.recordedOnOrder);
      const parts = [
        money,
        refundId,
        recorded === false ? "not recorded on order" : null,
      ].filter((p): p is string => Boolean(p));
      return parts.length > 0 ? parts.join(" · ") : "Stripe refund issued";
    }
    case "tracking_updated": {
      const prev = before ? asString(before.trackingUrl) : null;
      const next = after ? asString(after.trackingUrl) : null;
      if (!next) return "Tracking link cleared";
      if (!prev) return `Set to ${shortenTrackingUrl(next)}`;
      return `${shortenTrackingUrl(prev)} → ${shortenTrackingUrl(next)}`;
    }
    case "confirmation_resent": {
      const to = asString(payload.to);
      return to ? `to ${to}` : "Confirmation email resent";
    }
    case "message_sent": {
      const bodyLength = asNumber(payload.bodyLength);
      const hasPhoto = asBoolean(payload.hasPhoto);
      const photo = asString(payload.photo);
      const parts: string[] = [];
      if (bodyLength !== null && bodyLength > 0) {
        parts.push(`${bodyLength} chars`);
      }
      if (photo) parts.push(`photo: ${photo}`);
      else if (hasPhoto) parts.push("photo attached");
      return parts.length > 0 ? parts.join(" · ") : "Studio reply sent";
    }
  }
}

export function formatAuditTimestamp(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}
