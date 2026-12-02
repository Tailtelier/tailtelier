import { describe, it, expect, beforeAll, beforeEach } from "vitest";
import { act, fireEvent, screen, within } from "@testing-library/react";
import { renderWithProviders } from "@/lib/test/intl-render";
import { DesignReviewOption } from "@/components/DesignReviewOption";
import { useCart } from "@/components/hooks/useCart";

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

// Mirrors the order-level value so tests can assert the product page and the
// cart share one setting.
function CartValue() {
  const { designReview } = useCart();
  return <output data-testid="value">{designReview}</output>;
}

const skipRadio = (scope: HTMLElement = document.body) =>
  within(scope).getByRole("radio", { name: /Leave It to Us/ });
const previewRadio = (scope: HTMLElement = document.body) =>
  within(scope).getByRole("radio", { name: /Design with Us/ });

describe("DesignReviewOption", () => {
  it("defaults to design preview", () => {
    renderWithProviders(<DesignReviewOption idPrefix="t" />);
    expect(previewRadio()).toBeChecked();
    expect(skipRadio()).not.toBeChecked();
  });

  it("on the product page, asks for confirmation before skipping (and confirm applies it)", () => {
    renderWithProviders(
      <>
        <DesignReviewOption idPrefix="product" confirmSkip />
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
    expect(screen.getByTestId("value")).toHaveTextContent("preview");
    expect(skipRadio()).not.toBeChecked();
    expect(previewRadio()).toBeChecked();

    fireEvent.click(
      within(dialog).getByRole("button", { name: "Leave it to us" })
    );
    expect(dialog).not.toHaveAttribute("open");
    expect(screen.getByTestId("value")).toHaveTextContent("skip");
    expect(skipRadio()).toBeChecked();
  });

  it("cancelling the modal leaves the setting unchanged", () => {
    renderWithProviders(
      <>
        <DesignReviewOption idPrefix="product" confirmSkip />
        <CartValue />
      </>
    );
    fireEvent.click(skipRadio());
    const dialog = screen.getByRole("dialog", { hidden: true });
    fireEvent.click(
      within(dialog).getByRole("button", { name: "Go back" })
    );
    expect(dialog).not.toHaveAttribute("open");
    expect(screen.getByTestId("value")).toHaveTextContent("preview");
    expect(skipRadio()).not.toBeChecked();
    expect(previewRadio()).toBeChecked();
  });

  it("keeps the product page and cart in sync (one order-level value)", () => {
    renderWithProviders(
      <>
        <div data-testid="product">
          <DesignReviewOption idPrefix="product" confirmSkip />
        </div>
        <div data-testid="cart">
          <DesignReviewOption idPrefix="cart" />
        </div>
      </>
    );
    const product = screen.getByTestId("product");
    const cart = screen.getByTestId("cart");

    // The cart changes it directly (no modal there)…
    fireEvent.click(skipRadio(cart));
    expect(skipRadio(cart)).toBeChecked();
    // …and the product page reflects it.
    expect(skipRadio(product)).toBeChecked();

    // Going back to Design with Us on the product page never needs confirming.
    fireEvent.click(previewRadio(product));
    expect(previewRadio(product)).toBeChecked();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(previewRadio(cart)).toBeChecked();
  });

  it("persists the choice and resets it when the cart is cleared", () => {
    function Clear() {
      const { clear } = useCart();
      return <button onClick={clear}>clear</button>;
    }
    renderWithProviders(
      <>
        <DesignReviewOption idPrefix="cart" />
        <CartValue />
        <Clear />
      </>
    );
    fireEvent.click(skipRadio());
    expect(localStorage.getItem("tailtelier-design-review")).toBe("skip");

    act(() => {
      fireEvent.click(screen.getByRole("button", { name: "clear" }));
    });
    expect(screen.getByTestId("value")).toHaveTextContent("preview");
    expect(localStorage.getItem("tailtelier-design-review")).toBe("preview");
  });

  it("re-hydrates a stored skip choice", () => {
    localStorage.setItem("tailtelier-design-review", "skip");
    renderWithProviders(<CartValue />);
    expect(screen.getByTestId("value")).toHaveTextContent("skip");
  });
});

describe("DesignReviewOption — cart summary (compact)", () => {
  it("shows the product page's choice as a summary, with Edit to change it", () => {
    renderWithProviders(
      <>
        <div data-testid="product">
          <DesignReviewOption idPrefix="product" confirmSkip />
        </div>
        <div data-testid="cart">
          <DesignReviewOption idPrefix="cart" compact />
        </div>
      </>
    );
    const product = screen.getByTestId("product");
    const cart = screen.getByTestId("cart");

    // Summary only: no radios, the default choice, and the order-wide note.
    expect(within(cart).queryByRole("radio")).not.toBeInTheDocument();
    expect(cart).toHaveTextContent("Design with Us");
    expect(cart).toHaveTextContent("Applies to all items in your order.");

    // Choosing Leave It to Us on the product page carries into the cart.
    fireEvent.click(skipRadio(product));
    const dialog = screen.getByRole("dialog", { hidden: true });
    fireEvent.click(
      within(dialog).getByRole("button", { name: "Leave it to us" })
    );
    expect(cart).toHaveTextContent("Leave It to Us");
    expect(cart).not.toHaveTextContent("Design with Us");

    // Edit reveals both cards (no modal in the cart); picking folds back.
    fireEvent.click(
      within(cart).getByRole("button", { name: "Edit your design experience" })
    );
    expect(skipRadio(cart)).toBeChecked();
    fireEvent.click(previewRadio(cart));
    expect(within(cart).queryByRole("radio")).not.toBeInTheDocument();
    expect(cart).toHaveTextContent("Design with Us");
    expect(previewRadio(product)).toBeChecked();
  });

  it("folds back without changes when the current option is picked again", () => {
    renderWithProviders(<DesignReviewOption idPrefix="cart" compact />);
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
