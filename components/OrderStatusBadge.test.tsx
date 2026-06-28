import { describe, it, expect } from "vitest";
import { screen } from "@testing-library/react";
import { renderWithProviders } from "@/lib/test/intl-render";
import { OrderStatusBadge } from "@/components/OrderStatusBadge";

describe("OrderStatusBadge", () => {
  it("labels the pending state and exposes its variant", () => {
    renderWithProviders(<OrderStatusBadge status="pending" />);
    const badge = screen.getByText("Pending confirmation");
    expect(badge).toHaveAttribute("data-status", "pending");
  });

  it("labels the confirmed state and exposes its variant", () => {
    renderWithProviders(<OrderStatusBadge status="confirmed" />);
    const badge = screen.getByText("Confirmed");
    expect(badge).toHaveAttribute("data-status", "confirmed");
  });

  it.each([
    ["in_production", "In production"],
    ["shipped", "Shipped"],
    ["delivered", "Delivered"],
    ["cancelled", "Cancelled"],
  ])("labels the %s state and exposes its variant", (status, label) => {
    renderWithProviders(<OrderStatusBadge status={status} />);
    const badge = screen.getByText(label);
    expect(badge).toHaveAttribute("data-status", status);
  });

  it("falls back to the raw status and a neutral variant for unknown states", () => {
    renderWithProviders(<OrderStatusBadge status="refunded" />);
    const badge = screen.getByText("refunded");
    expect(badge).toHaveAttribute("data-status", "neutral");
  });
});
