import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { OrderStatusBadge } from "@/components/OrderStatusBadge";

describe("OrderStatusBadge", () => {
  it("labels and styles the pending state", () => {
    render(<OrderStatusBadge status="pending" />);
    const badge = screen.getByText("Pending confirmation");
    expect(badge).toHaveClass("order-status", "order-status-pending");
  });

  it("labels and styles the confirmed state", () => {
    render(<OrderStatusBadge status="confirmed" />);
    const badge = screen.getByText("Confirmed");
    expect(badge).toHaveClass("order-status", "order-status-confirmed");
  });

  it.each([
    ["in_production", "In production", "order-status-in_production"],
    ["shipped", "Shipped", "order-status-shipped"],
    ["delivered", "Delivered", "order-status-delivered"],
    ["cancelled", "Cancelled", "order-status-cancelled"],
  ])("labels and styles the %s state", (status, label, variantClass) => {
    render(<OrderStatusBadge status={status} />);
    const badge = screen.getByText(label);
    expect(badge).toHaveClass("order-status", variantClass);
  });

  it("falls back to the raw status and a neutral variant for unknown states", () => {
    render(<OrderStatusBadge status="refunded" />);
    const badge = screen.getByText("refunded");
    expect(badge).toHaveClass("order-status", "order-status-neutral");
  });
});
