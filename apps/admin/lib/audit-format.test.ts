import { describe, expect, it } from "vitest";
import {
  extractAuditDiffs,
  extractAuditMetadata,
  readAuditOrderNumber,
  shortenTrackingUrl,
  summarizeAuditLog,
} from "./audit-format";

describe("extractAuditDiffs", () => {
  it("extracts before/after field pairs across union of keys", () => {
    const diffs = extractAuditDiffs({
      orderNumber: "TT-7K3P9QM",
      before: { status: "in_production", trackingUrl: null },
      after: { status: "shipped", trackingUrl: "https://ups.com/track/123" },
    });

    expect(diffs).toEqual([
      { field: "status", before: "in_production", after: "shipped" },
      {
        field: "trackingUrl",
        before: "null",
        after: "https://ups.com/track/123",
      },
    ]);
  });

  it("returns empty array when before/after are absent", () => {
    expect(extractAuditDiffs({ orderNumber: "TT-1", to: "a@b.com" })).toEqual(
      []
    );
  });
});

describe("summarizeAuditLog", () => {
  it("summarizes status_updated with and without tracking", () => {
    expect(
      summarizeAuditLog("status_updated", {
        before: { status: "pending" },
        after: { status: "confirmed" },
      })
    ).toBe("pending → confirmed");

    expect(
      summarizeAuditLog("status_updated", {
        before: { status: "in_production", trackingUrl: null },
        after: { status: "shipped", trackingUrl: "https://ups.com/123" },
      })
    ).toBe("in_production → shipped · tracking set");
  });

  it("summarizes order_cancelled with refund intent", () => {
    expect(
      summarizeAuditLog("order_cancelled", {
        before: { status: "confirmed" },
        after: { status: "cancelled" },
        refundRequested: true,
      })
    ).toBe("confirmed → cancelled · refund requested");
  });

  it("summarizes refund_issued including partial failure warning", () => {
    expect(
      summarizeAuditLog("refund_issued", {
        amountTotal: 6900,
        currency: "usd",
        stripeRefundId: "re_123",
        recordedOnOrder: true,
      })
    ).toBe("$69.00 USD · re_123");

    expect(
      summarizeAuditLog("refund_issued", {
        amountTotal: 6900,
        currency: "usd",
        stripeRefundId: "re_partial",
        recordedOnOrder: false,
      })
    ).toBe("$69.00 USD · re_partial · not recorded on order");
  });

  it("summarizes tracking_updated for set, replace, and clear", () => {
    expect(
      summarizeAuditLog("tracking_updated", {
        before: { trackingUrl: "https://tools.usps.com/go/Track?tLabels=111" },
        after: { trackingUrl: null },
      })
    ).toBe("Tracking link cleared");

    expect(
      summarizeAuditLog("tracking_updated", {
        before: { trackingUrl: null },
        after: { trackingUrl: "https://www.ups.com/track/123" },
      })
    ).toBe("Set to ups.com/track/123");
  });

  it("summarizes confirmation_resent and message_sent", () => {
    expect(
      summarizeAuditLog("confirmation_resent", { to: "ada@example.com" })
    ).toBe("to ada@example.com");

    expect(
      summarizeAuditLog("message_sent", {
        bodyLength: 42,
        hasPhoto: true,
        photo: "proof.png",
      })
    ).toBe("42 chars · photo: proof.png");
  });
});

describe("extractAuditMetadata & helpers", () => {
  it("extracts metadata for refund_issued and message_sent", () => {
    expect(
      extractAuditMetadata("refund_issued", {
        amountTotal: 4900,
        currency: "usd",
        stripeRefundId: "re_9",
        recordedOnOrder: false,
      })
    ).toEqual([
      { label: "Amount", value: "$49.00 USD" },
      { label: "Stripe refund", value: "re_9" },
      { label: "Recorded on order", value: "No — check Stripe" },
    ]);

    expect(
      extractAuditMetadata("message_sent", {
        messageId: "m1",
        bodyLength: 10,
        hasPhoto: true,
        photo: "tag.jpg",
      })
    ).toEqual([
      { label: "Message ID", value: "m1" },
      { label: "Body length", value: "10 chars" },
      { label: "Photo", value: "tag.jpg" },
    ]);
  });

  it("reads orderNumber and shortens long tracking URLs safely", () => {
    expect(readAuditOrderNumber({ orderNumber: "TT-7K3P9QM" })).toBe(
      "TT-7K3P9QM"
    );
    expect(readAuditOrderNumber({})).toBeNull();
    expect(
      shortenTrackingUrl(
        "https://tools.usps.com/go/TrackConfirmAction?tLabels=94001118992233"
      )
    ).toBe("tools.usps.com/…1118992233");
  });
});
