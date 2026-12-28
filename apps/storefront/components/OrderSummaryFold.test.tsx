import { describe, it, expect } from "vitest";
import { fireEvent, screen } from "@testing-library/react";
import { renderWithProviders } from "@/lib/test/intl-render";
import { OrderSummaryFold } from "@/components/OrderSummaryFold";

const pendant = {
  name: "Pet Portrait Pendant",
  metal: "Sterling silver",
  quantity: 1,
  photoUrl: "https://store.public.blob.vercel-storage.com/biscuit.jpg",
};

// The fold row is phone-only (display: none at jsdom's default width), so
// queries look past visibility.
const toggle = () => screen.getByRole("button", { hidden: true });

describe("OrderSummaryFold", () => {
  it("names a single item with its options and the total", () => {
    const { container } = renderWithProviders(
      <OrderSummaryFold items={[pendant]} total="129.00 USD" hasMoreDetails>
        <p>Shipping to Mia</p>
      </OrderSummaryFold>
    );
    expect(toggle()).toHaveTextContent("Pet Portrait Pendant");
    expect(toggle()).toHaveTextContent("Sterling silver × 1 · 129.00 USD");
    expect(container.querySelector("img")).toHaveAttribute(
      "src",
      pendant.photoUrl
    );
  });

  it("counts several items and shows only the total", () => {
    renderWithProviders(
      <OrderSummaryFold items={[pendant, pendant]} total="258.00 USD" hasMoreDetails={false}>
        <p>Lines</p>
      </OrderSummaryFold>
    );
    expect(toggle()).toHaveTextContent("2 items");
    expect(toggle()).toHaveTextContent("258.00 USD");
    expect(toggle()).not.toHaveTextContent("Sterling silver");
  });

  it("toggles the details open and closed", () => {
    renderWithProviders(
      <OrderSummaryFold items={[pendant]} total="129.00 USD" hasMoreDetails>
        <p>Shipping to Mia</p>
      </OrderSummaryFold>
    );
    expect(toggle()).toHaveAttribute("aria-expanded", "false");
    expect(toggle()).toHaveTextContent("Details");

    fireEvent.click(toggle());
    expect(toggle()).toHaveAttribute("aria-expanded", "true");
    expect(toggle()).toHaveTextContent("Hide");
    expect(screen.getByText("Shipping to Mia").parentElement).toHaveAttribute(
      "data-open",
      "true"
    );
  });

  it("is not a toggle when a single item has nothing more to show", () => {
    renderWithProviders(
      <OrderSummaryFold
        items={[{ ...pendant, photoUrl: undefined }]}
        total="129.00 USD"
        hasMoreDetails={false}
      >
        {null}
      </OrderSummaryFold>
    );
    expect(screen.queryByRole("button", { hidden: true })).not.toBeInTheDocument();
    expect(screen.getByText("Pet Portrait Pendant")).toBeInTheDocument();
  });

  it("drops a thumbnail whose photoUrl is not on a Vercel Blob host", () => {
    const { container } = renderWithProviders(
      <OrderSummaryFold
        items={[{ ...pendant, photoUrl: "https://example.com/tracker.jpg" }]}
        total="129.00 USD"
        hasMoreDetails={false}
      >
        {null}
      </OrderSummaryFold>
    );
    expect(container.querySelector("img")).toBeNull();
    expect(screen.queryByRole("button", { hidden: true })).not.toBeInTheDocument();
  });
});
