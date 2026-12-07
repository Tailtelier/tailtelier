import { describe, it, expect } from "vitest";
import { fireEvent, screen } from "@testing-library/react";
import { renderWithProviders } from "@/lib/test/intl-render";
import { OrderSummaryFold } from "@/components/OrderSummaryFold";

describe("OrderSummaryFold", () => {
  it("toggles the details open and closed", () => {
    renderWithProviders(
      <OrderSummaryFold title="Pet Portrait Pendant" subtitle="× 1 · 129.00 USD" hasDetails>
        <p>Shipping to Mia</p>
      </OrderSummaryFold>
    );
    // The row is phone-only (display: none at jsdom's default width), so look
    // past visibility.
    const toggle = screen.getByRole("button", { hidden: true });
    expect(toggle).toHaveTextContent("Pet Portrait Pendant");
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(toggle).toHaveTextContent("Details");
    expect(screen.getByText("129.00 USD", { exact: false })).toBeInTheDocument();

    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute("aria-expanded", "true");
    expect(toggle).toHaveTextContent("Hide");
    expect(screen.getByText("Shipping to Mia").parentElement).toHaveAttribute(
      "data-open",
      "true"
    );
  });

  it("is not a toggle when there are no further details", () => {
    renderWithProviders(
      <OrderSummaryFold title="Pendant" hasDetails={false}>
        {null}
      </OrderSummaryFold>
    );
    expect(screen.queryByRole("button", { hidden: true })).not.toBeInTheDocument();
    expect(screen.getByText("Pendant")).toBeInTheDocument();
  });
});
