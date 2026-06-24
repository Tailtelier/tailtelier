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

  it("falls back to the raw status and a neutral variant for unknown states", () => {
    render(<OrderStatusBadge status="shipped" />);
    const badge = screen.getByText("shipped");
    expect(badge).toHaveClass("order-status", "order-status-neutral");
  });
});
