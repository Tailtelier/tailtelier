import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AuditTrailList, type AuditTrailEntry } from "./AuditTrailList";

const SAMPLE_ENTRIES: AuditTrailEntry[] = [
  {
    id: "audit-1",
    actorEmail: "tony@tailtelier.com",
    action: "refund_issued",
    orderId: "8f4e2c1a-9b7d-4e3f-a1c2-5d6e7f8a9b0c",
    payload: {
      orderNumber: "TT-7K3P9QM",
      before: { stripeRefundId: null, refundedAt: null },
      after: {
        stripeRefundId: "re_test_999",
        refundedAt: "2026-12-27T05:15:12.345Z",
      },
      stripeRefundId: "re_test_999",
      recordedOnOrder: true,
      amountTotal: 6900,
      currency: "usd",
    },
    ipAddress: "203.0.113.42",
    createdAt: "2026-12-27T05:15:12.345Z",
  },
  {
    id: "audit-2",
    actorEmail: "aurora@tailtelier.com",
    action: "confirmation_resent",
    orderId: "8f4e2c1a-9b7d-4e3f-a1c2-5d6e7f8a9b0c",
    payload: {
      orderNumber: "TT-7K3P9QM",
      to: "ada@example.com",
    },
    ipAddress: null,
    createdAt: "2026-12-26T22:05:00.000Z",
  },
];

describe("AuditTrailList", () => {
  it("renders empty message when no entries exist", () => {
    render(
      <AuditTrailList
        entries={[]}
        emptyMessage="No admin actions recorded for this order yet."
      />
    );
    expect(
      screen.getByText("No admin actions recorded for this order yet.")
    ).toBeInTheDocument();
  });

  it("expands before/after diffs, actor/IP footer, and toggles Raw JSON", async () => {
    const user = userEvent.setup();
    render(<AuditTrailList entries={SAMPLE_ENTRIES} />);

    const refundToggle = screen.getByRole("button", {
      name: /Refund issued/i,
    });
    expect(refundToggle).toHaveAttribute("aria-expanded", "false");

    await user.click(refundToggle);
    expect(refundToggle).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByText("stripeRefundId")).toBeInTheDocument();
    expect(screen.getByText("re_test_999")).toBeInTheDocument();
    expect(screen.getByText("$69.00 USD")).toBeInTheDocument();
    expect(screen.getByText("203.0.113.42")).toBeInTheDocument();

    // Toggle to Raw JSON
    await user.click(screen.getByRole("button", { name: "Raw JSON" }));
    expect(screen.getByText(/"stripeRefundId": "re_test_999"/)).toBeInTheDocument();

    // Toggle back to structured diff
    await user.click(screen.getByRole("button", { name: "Show diff" }));
    expect(screen.getByText("stripeRefundId")).toBeInTheDocument();
  });

  it("shows order links when showOrderLink is enabled and switches expanded rows", async () => {
    const user = userEvent.setup();
    render(<AuditTrailList entries={SAMPLE_ENTRIES} showOrderLink />);

    const orderLinks = screen.getAllByRole("link", { name: "TT-7K3P9QM" });
    expect(orderLinks).toHaveLength(2);
    expect(orderLinks[0]).toHaveAttribute(
      "href",
      "/orders/8f4e2c1a-9b7d-4e3f-a1c2-5d6e7f8a9b0c"
    );

    await user.click(
      screen.getByRole("button", { name: /Confirmation resent/i })
    );
    expect(screen.getByText("ada@example.com")).toBeInTheDocument();
    expect(screen.getByText("unavailable")).toBeInTheDocument();
  });
});
