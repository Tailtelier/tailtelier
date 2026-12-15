import { describe, it, expect, beforeAll, beforeEach } from "vitest";
import { useState } from "react";
import { act, fireEvent, screen, within } from "@testing-library/react";
import { renderWithProviders } from "@/lib/test/intl-render";
import { DesignModeOption } from "@/components/DesignModeOption";
import { useCart } from "@/components/hooks/useCart";
import type { DesignMode } from "@/lib/orders/design-mode";

// jsdom doesn't implement <dialog>.showModal()/close(); give it the minimal
// behaviour the component relies on (toggling `open`, firing "close").
beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function () {
    this.setAttribute("open", "");
  };
  HTMLDialogElement.prototype.close = function () {
    if (!this.hasAttribute("open")) return;
    this.removeAttribute("open");
    this.dispatchEvent(new Event("close"));
  };
});

beforeEach(() => localStorage.clear());

// Mirrors the cart's order-level value.
function CartValue() {
  const { designMode } = useCart();
  return <output data-testid="value">{designMode}</output>;
}

// The product page's usage: a local selection (null while untouched), shown
// alongside so tests can assert what would be written to the cart on add.
function ProductPicker() {
  const [choice, setChoice] = useState<DesignMode | null>(null);
  return (
    <>
      <DesignModeOption
        idPrefix="product"
        confirm
        value={choice}
        onChange={setChoice}
      />
      <output data-testid="choice">{choice ?? "untouched"}</output>
    </>
  );
}

// Seeds the cart as if a product had already been added with `mode`.
function seedCart(mode: DesignMode) {
  localStorage.setItem(
    "tailtelier-cart",
    JSON.stringify([
      {
        id: "collar-tags-Gold",
        slug: "collar-tags",
        name: "Pet Collar Tags",
        metal: "Gold",
        price: 49,
        qty: 1,
      },
    ])
  );
  localStorage.setItem("tailtelier-design-mode", mode);
}

const skipRadio = (scope: HTMLElement = document.body) =>
  within(scope).getByRole("radio", { name: /Leave It to Us/ });
const previewRadio = (scope: HTMLElement = document.body) =>
  within(scope).getByRole("radio", { name: /Design with Us/ });

describe("DesignModeOption", () => {
  it("defaults to design preview", () => {
    renderWithProviders(<DesignModeOption idPrefix="t" />);
    expect(previewRadio()).toBeChecked();
    expect(skipRadio()).not.toBeChecked();
  });

  it("on the product page, asks for confirmation before skipping (and confirm applies it locally)", () => {
    renderWithProviders(
      <>
        <ProductPicker />
        <CartValue />
      </>
    );
    // The product page shows the same two cards, under the step heading.
    expect(screen.getByText("Your design experience")).toBeInTheDocument();
    expect(previewRadio()).toBeChecked();
    fireEvent.click(skipRadio());

    const dialog = screen.getByRole("dialog", { hidden: true });
    expect(dialog).toHaveAttribute("open");
    expect(dialog).toHaveTextContent(/every piece in your order/);
    // Not applied until confirmed.
    expect(screen.getByTestId("choice")).toHaveTextContent("untouched");
    expect(skipRadio()).not.toBeChecked();
    expect(previewRadio()).toBeChecked();

    fireEvent.click(
      within(dialog).getByRole("button", { name: "Leave it to us" })
    );
    expect(dialog).not.toHaveAttribute("open");
    expect(screen.getByTestId("choice")).toHaveTextContent("skip");
    expect(skipRadio()).toBeChecked();
    // The cart only changes when the product is added (ProductBuyForm).
    expect(screen.getByTestId("value")).toHaveTextContent("preview");
  });

  it("cancelling the modal leaves the setting unchanged", () => {
    renderWithProviders(<ProductPicker />);
    fireEvent.click(skipRadio());
    const dialog = screen.getByRole("dialog", { hidden: true });
    fireEvent.click(within(dialog).getByRole("button", { name: "Go back" }));
    expect(dialog).not.toHaveAttribute("open");
    expect(screen.getByTestId("choice")).toHaveTextContent("untouched");
    expect(skipRadio()).not.toBeChecked();
    expect(previewRadio()).toBeChecked();
  });

  it("starts at Design with Us on the product page even when the cart is set to Leave It to Us", () => {
    seedCart("skip");
    renderWithProviders(
      <>
        <div data-testid="product">
          <ProductPicker />
        </div>
        <div data-testid="cart">
          <DesignModeOption idPrefix="cart" />
        </div>
      </>
    );
    expect(previewRadio(screen.getByTestId("product"))).toBeChecked();
    expect(skipRadio(screen.getByTestId("cart"))).toBeChecked();
  });

  it("changing it in the cart doesn't change the product page", () => {
    renderWithProviders(
      <>
        <div data-testid="product">
          <ProductPicker />
        </div>
        <div data-testid="cart">
          <DesignModeOption idPrefix="cart" />
        </div>
      </>
    );
    const cart = screen.getByTestId("cart");
    // The cart changes it directly (no modal there)...
    fireEvent.click(skipRadio(cart));
    expect(skipRadio(cart)).toBeChecked();
    // ...and the product page keeps its own selection.
    expect(previewRadio(screen.getByTestId("product"))).toBeChecked();
    expect(
      screen.getByRole("dialog", { hidden: true })
    ).not.toHaveAttribute("open");
  });

  it("switching back to Design with Us needs no confirmation when the cart isn't Leave It to Us", () => {
    renderWithProviders(<ProductPicker />);
    const dialog = screen.getByRole("dialog", { hidden: true });
    fireEvent.click(skipRadio());
    fireEvent.click(
      within(dialog).getByRole("button", { name: "Leave it to us" })
    );
    fireEvent.click(previewRadio());
    expect(dialog).not.toHaveAttribute("open");
    expect(screen.getByTestId("choice")).toHaveTextContent("preview");
  });

  it("warns before Design with Us overrides a cart set to Leave It to Us (clicking the default counts)", () => {
    seedCart("skip");
    renderWithProviders(<ProductPicker />);
    // Already shown selected; clicking it is still an explicit choice.
    fireEvent.click(previewRadio());

    const dialog = screen.getByRole("dialog", { hidden: true });
    expect(dialog).toHaveAttribute("open");
    expect(dialog).toHaveTextContent(
      "Switch your whole order to Design with Us?"
    );
    expect(dialog).toHaveTextContent(/every piece in your order/);

    // Cancel keeps it untouched, so adding wouldn't override the cart.
    fireEvent.click(within(dialog).getByRole("button", { name: "Go back" }));
    expect(dialog).not.toHaveAttribute("open");
    expect(screen.getByTestId("choice")).toHaveTextContent("untouched");

    // Confirm makes it the customer's choice.
    fireEvent.click(previewRadio());
    fireEvent.click(
      within(dialog).getByRole("button", { name: "Design with Us" })
    );
    expect(dialog).not.toHaveAttribute("open");
    expect(screen.getByTestId("choice")).toHaveTextContent("preview");

    // Once confirmed, picking it again doesn't ask twice.
    fireEvent.click(previewRadio());
    expect(dialog).not.toHaveAttribute("open");
  });

  it("warns when switching from Leave It to Us back to Design with Us over a Leave It to Us cart", () => {
    seedCart("skip");
    renderWithProviders(<ProductPicker />);
    const dialog = screen.getByRole("dialog", { hidden: true });
    fireEvent.click(skipRadio());
    fireEvent.click(
      within(dialog).getByRole("button", { name: "Leave it to us" })
    );
    expect(screen.getByTestId("choice")).toHaveTextContent("skip");

    fireEvent.click(previewRadio());
    expect(dialog).toHaveAttribute("open");
    expect(dialog).toHaveTextContent(
      "Switch your whole order to Design with Us?"
    );
    // Not applied until confirmed.
    expect(skipRadio()).toBeChecked();
    fireEvent.click(
      within(dialog).getByRole("button", { name: "Design with Us" })
    );
    expect(screen.getByTestId("choice")).toHaveTextContent("preview");
  });

  it("persists the choice and resets it when the cart is cleared", () => {
    function Clear() {
      const { clear } = useCart();
      return <button onClick={clear}>clear</button>;
    }
    renderWithProviders(
      <>
        <DesignModeOption idPrefix="cart" />
        <CartValue />
        <Clear />
      </>
    );
    fireEvent.click(skipRadio());
    expect(localStorage.getItem("tailtelier-design-mode")).toBe("skip");

    act(() => {
      fireEvent.click(screen.getByRole("button", { name: "clear" }));
    });
    expect(screen.getByTestId("value")).toHaveTextContent("preview");
    expect(localStorage.getItem("tailtelier-design-mode")).toBe("preview");
  });

  it("re-hydrates a stored skip choice", () => {
    localStorage.setItem("tailtelier-design-mode", "skip");
    renderWithProviders(<CartValue />);
    expect(screen.getByTestId("value")).toHaveTextContent("skip");
  });
});

describe("DesignModeOption — cart summary (compact)", () => {
  it("shows the cart's choice as a summary, with Edit to change it", () => {
    renderWithProviders(<DesignModeOption idPrefix="cart" compact />);

    // Summary only: no radios, the default choice, and the order-wide note.
    expect(screen.queryByRole("radio")).not.toBeInTheDocument();
    expect(document.body).toHaveTextContent("Design with Us");
    expect(document.body).toHaveTextContent(
      "Applies to all items in your order."
    );

    // Edit reveals both cards (no modal in the cart); picking folds back.
    fireEvent.click(
      screen.getByRole("button", { name: "Edit your design experience" })
    );
    expect(previewRadio()).toBeChecked();
    fireEvent.click(skipRadio());
    expect(screen.queryByRole("radio")).not.toBeInTheDocument();
    expect(document.body).toHaveTextContent("Leave It to Us");
    expect(document.body).not.toHaveTextContent("Design with Us");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("folds back without changes when the current option is picked again", () => {
    renderWithProviders(<DesignModeOption idPrefix="cart" compact />);
    fireEvent.click(
      screen.getByRole("button", { name: "Edit your design experience" })
    );
    fireEvent.click(previewRadio());
    expect(screen.queryByRole("radio")).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Edit your design experience" })
    ).toHaveFocus();
  });
});
