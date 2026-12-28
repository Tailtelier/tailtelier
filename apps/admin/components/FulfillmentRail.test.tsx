import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { FulfillmentLegend, FulfillmentRail } from "./FulfillmentRail";

describe("FulfillmentRail", () => {
  it("announces the active lifecycle stage in compact ledger mode", () => {
    const { rerender } = render(
      <FulfillmentRail status="pending" variant="compact" />
    );
    expect(
      screen.getByRole("img", { name: "Stage 1 of 5: Pending" })
    ).toBeInTheDocument();

    rerender(<FulfillmentRail status="in_production" variant="compact" />);
    expect(
      screen.getByRole("img", { name: "Stage 3 of 5: Crafting" })
    ).toBeInTheDocument();

    rerender(<FulfillmentRail status="cancelled" variant="compact" />);
    expect(
      screen.getByRole("img", { name: "Cancelled order" })
    ).toBeInTheDocument();
  });

  it("renders all five labeled steps with aria-current on the active step in expanded mode", () => {
    render(<FulfillmentRail status="shipped" variant="expanded" />);

    const list = screen.getByRole("list", { name: "Order lifecycle progress" });
    const items = list.querySelectorAll("li");
    expect(items).toHaveLength(5);
    expect(items[3]).toHaveAttribute("aria-current", "step");
    expect(items[0]).toHaveAttribute("data-filled", "true");
    expect(items[2]).toHaveAttribute("data-filled", "true");
    expect(items[4]).toHaveAttribute("data-filled", "false");
  });

  it("renders the compact fulfillment legend", () => {
    render(<FulfillmentLegend />);
    expect(screen.getByText("01 Pending proof")).toBeInTheDocument();
  });
});
