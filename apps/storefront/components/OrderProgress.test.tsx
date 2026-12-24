import { describe, it, expect } from "vitest";
import { screen, within } from "@testing-library/react";
import { renderWithProviders } from "@/lib/test/intl-render";
import { OrderProgress } from "@/components/OrderProgress";

describe("OrderProgress", () => {
  it("shows every stage with the order's current one marked", () => {
    renderWithProviders(<OrderProgress status="pending" />);
    const list = screen.getByRole("list", { name: "Order progress" });
    const items = within(list).getAllByRole("listitem");
    expect(items).toHaveLength(6);
    expect(items[0]).toHaveAttribute("data-state", "completed");
    expect(items[1]).toHaveAttribute("aria-current", "step");
    expect(items[1]).toHaveTextContent("Design & Chat");
    expect(items[2]).toHaveAttribute("data-state", "upcoming");
  });

  it("follows the status through production", () => {
    renderWithProviders(<OrderProgress status="in_production" />);
    const current = screen.getByRole("listitem", { current: "step" });
    expect(current).toHaveTextContent("Production");
  });

  it("stops pulsing once the order is delivered", () => {
    renderWithProviders(<OrderProgress status="delivered" />);
    expect(screen.getByRole("list")).toHaveAttribute("data-pulse", "false");
  });

  it("renders nothing for a cancelled order", () => {
    const { container } = renderWithProviders(<OrderProgress status="cancelled" />);
    expect(container).toBeEmptyDOMElement();
  });

  it("adds a current-step caption in the compact variant", () => {
    renderWithProviders(<OrderProgress status="pending" variant="compact" />);
    expect(screen.getByRole("list", { name: "Order progress" })).toHaveAttribute(
      "data-variant",
      "compact"
    );
    expect(screen.getByText("Step 2 of 6", { exact: false })).toBeInTheDocument();
  });

  it("has no caption in the default variant", () => {
    renderWithProviders(<OrderProgress status="pending" />);
    expect(screen.queryByText("Step 2 of 6", { exact: false })).not.toBeInTheDocument();
  });

  it("shows a confirmed design as a ticked, still milestone", () => {
    renderWithProviders(<OrderProgress status="confirmed" />);
    const list = screen.getByRole("list", { name: "Order progress" });
    const current = within(list).getByRole("listitem", { current: "step" });
    expect(current).toHaveTextContent("Design Confirmed");
    expect(current).toHaveAttribute("data-state", "completed");
    expect(list).toHaveAttribute("data-pulse", "false");
  });
});
