import { describe, it, expect, beforeAll, beforeEach, vi } from "vitest";
import { useState } from "react";
import { act, fireEvent, screen, within } from "@testing-library/react";
import { renderWithProviders } from "@/lib/test/intl-render";
import {
  DesignModeConfirmDialog,
  DesignModeOption,
  type DesignModeConfirmation,
} from "@/components/DesignModeOption";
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

// The product page's usage: a local selection, shown alongside so tests can
// assert it without the cart changing.
function ProductPicker({ initial = "preview" }: { initial?: DesignMode | null }) {
  const [choice, setChoice] = useState<DesignMode | null>(initial);
  return (
    <>
      <DesignModeOption idPrefix="product" value={choice} onChange={setChoice} />
      <output data-testid="choice">{choice ?? "none"}</output>
    </>
  );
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

  it("on the product page, switching options applies locally with no popup and no cart change", () => {
    renderWithProviders(
      <>
        <ProductPicker />
        <CartValue />
      </>
    );
    expect(screen.getByText("Your design experience")).toBeInTheDocument();

    fireEvent.click(skipRadio());
    expect(skipRadio()).toBeChecked();
    expect(screen.getByTestId("choice")).toHaveTextContent("skip");

    fireEvent.click(previewRadio());
    expect(previewRadio()).toBeChecked();
    expect(screen.getByTestId("choice")).toHaveTextContent("preview");

    // No confirmation on selection — not even a dialog in the tree.
    expect(screen.queryByRole("dialog", { hidden: true })).not.toBeInTheDocument();
    // The cart only changes when the product is added (ProductBuyForm).
    expect(screen.getByTestId("value")).toHaveTextContent("preview");
  });

  it("shows no option selected while the product page's value is unknown (cart not hydrated)", () => {
    renderWithProviders(<ProductPicker initial={null} />);
    expect(previewRadio()).not.toBeChecked();
    expect(skipRadio()).not.toBeChecked();
  });

  it("changes the cart directly from the cart picker, without a popup", () => {
    renderWithProviders(
      <>
        <DesignModeOption idPrefix="cart" />
        <CartValue />
      </>
    );
    fireEvent.click(skipRadio());
    expect(skipRadio()).toBeChecked();
    expect(screen.getByTestId("value")).toHaveTextContent("skip");
    expect(screen.queryByRole("dialog", { hidden: true })).not.toBeInTheDocument();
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

describe("DesignModeConfirmDialog", () => {
  function renderDialog(pending: DesignModeConfirmation | null) {
    const onConfirm = vi.fn();
    const onCancel = vi.fn();
    const view = renderWithProviders(
      <DesignModeConfirmDialog
        idPrefix="t"
        pending={pending}
        onConfirm={onConfirm}
        onCancel={onCancel}
      />
    );
    const dialog = screen.getByRole("dialog", { hidden: true });
    return { dialog, onConfirm, onCancel, view };
  }

  it("stays closed with nothing pending", () => {
    const { dialog } = renderDialog(null);
    expect(dialog).not.toHaveAttribute("open");
  });

  it("empty cart: explains what the option means and that it covers the whole order", () => {
    const { dialog, onConfirm } = renderDialog({ kind: "new", mode: "skip" });
    expect(dialog).toHaveAttribute("open");
    expect(dialog).toHaveTextContent("Leave It to Us for your whole order?");
    expect(dialog).toHaveTextContent(/no design preview or revisions/);
    expect(dialog).toHaveTextContent(/every item in your order/);
    // Key points are emphasised.
    expect(within(dialog).getByText("no design preview or revisions").tagName).toBe("STRONG");
    fireEvent.click(within(dialog).getByRole("button", { name: "Add to cart" }));
    expect(onConfirm).toHaveBeenCalledOnce();
  });

  it("differs from the cart: explains the change applies to all items in the cart", () => {
    const { dialog, onCancel, onConfirm } = renderDialog({
      kind: "change",
      mode: "preview",
      cartMode: "skip",
    });
    expect(dialog).toHaveAttribute("open");
    expect(dialog).toHaveTextContent(
      "Switch your whole order to Design with Us?"
    );
    expect(dialog).toHaveTextContent(/Your cart is set to Leave It to Us/);
    expect(dialog).toHaveTextContent(/every item in your cart, including ones already added/);
    expect(dialog).toHaveTextContent(/This item won't be added/);
    fireEvent.click(within(dialog).getByRole("button", { name: "Go back" }));
    expect(onCancel).toHaveBeenCalledOnce();
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it("treats Escape (a native close while pending) as cancel", () => {
    const { dialog, onCancel } = renderDialog({ kind: "new", mode: "preview" });
    act(() => {
      (dialog as HTMLDialogElement).close();
    });
    expect(onCancel).toHaveBeenCalledOnce();
  });
});
