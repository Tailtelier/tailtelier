import { describe, it, expect, beforeAll, beforeEach, vi } from "vitest";
import { act, screen, fireEvent, waitFor, within } from "@testing-library/react";
import { renderWithProviders } from "@/lib/test/intl-render";
import { ProductBuyForm } from "@/components/ProductBuyForm";
import { DesignModeOption } from "@/components/DesignModeOption";
import { useCart } from "@/components/hooks/useCart";

// Control the Blob upload from each test: resolve it to assert the "saved"
// flow, or leave it pending to assert the in-flight (disabled) state.
const upload = vi.fn();
vi.mock("@vercel/blob/client", () => ({
  upload: (...args: unknown[]) => upload(...args),
}));

const STORAGE_KEY = "tailtelier-cart";
const DESIGN_MODE_KEY = "tailtelier-design-mode";

// jsdom doesn't implement <dialog>.showModal()/close().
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

function renderForm(extra?: React.ReactNode) {
  return renderWithProviders(
    <>
      <div data-testid="product">
        <ProductBuyForm
          slug="collar-tags"
          name="Pet Collar Tags"
          price={49}
          metals={["Stainless steel", "Gold"]}
        />
      </div>
      {extra}
    </>
  );
}

const dialog = () => screen.getByRole("dialog", { hidden: true });

// The empty-cart Add to Cart confirmation: accept it.
function confirmAdd() {
  expect(dialog()).toHaveAttribute("open");
  fireEvent.click(within(dialog()).getByRole("button", { name: "Add to cart" }));
}

function selectPhoto() {
  const input = document.getElementById("pet-photo-collar-tags") as HTMLInputElement;
  const file = new File(["x"], "buddy.png", { type: "image/png" });
  fireEvent.change(input, { target: { files: [file] } });
}

beforeEach(() => {
  localStorage.clear();
  upload.mockReset();
  // jsdom has no object-URL support; the form revokes the URL on cleanup too.
  URL.createObjectURL = vi.fn(() => "blob:preview");
  URL.revokeObjectURL = vi.fn();
});

describe("ProductBuyForm — photo required before add to cart", () => {
  it("disables the CTA until a photo is chosen", () => {
    renderForm();

    const cta = screen.getByRole("button", { name: /add a photo to continue/i });
    expect(cta).toBeDisabled();
  });

  it("keeps the CTA disabled while the upload is in flight", async () => {
    // A never-resolving upload keeps the form in the "uploading" state.
    upload.mockReturnValue(new Promise(() => {}));
    renderForm();

    selectPhoto();

    const cta = await screen.findByRole("button", { name: /saving photo/i });
    expect(cta).toBeDisabled();
  });

  it("enables the CTA once the photo is uploaded and carries the URL into the cart", async () => {
    upload.mockResolvedValue({ url: "https://blob.example/buddy.png" });
    renderForm();

    selectPhoto();

    const cta = await screen.findByRole("button", { name: /add to cart — \$49/i });
    expect(cta).toBeEnabled();

    fireEvent.click(cta);
    confirmAdd();

    await waitFor(() => {
      const cart = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]");
      expect(cart).toHaveLength(1);
      expect(cart[0]).toMatchObject({
        slug: "collar-tags",
        photo: "buddy.png",
        photoUrl: "https://blob.example/buddy.png",
      });
    });
  });

  it("resets the form's photo and metal selection after adding to cart", async () => {
    upload.mockResolvedValue({ url: "https://blob.example/buddy.png" });
    renderForm();

    // Pick a non-default metal so we can assert it returns to the default.
    fireEvent.click(screen.getByRole("button", { name: "Gold" }));
    expect(screen.getByRole("button", { name: "Gold" })).toHaveAttribute(
      "aria-pressed",
      "true"
    );

    selectPhoto();
    const cta = await screen.findByRole("button", { name: /add to cart — \$49/i });
    fireEvent.click(cta);
    confirmAdd();

    // The chosen photo preview clears: the dropzone returns and the file name
    // is gone.
    await waitFor(() => {
      expect(screen.queryByText("buddy.png")).not.toBeInTheDocument();
    });
    expect(screen.getByText(/choose a photo/i)).toBeInTheDocument();

    // The metal selection returns to the default (first option).
    expect(
      screen.getByRole("button", { name: "Stainless steel" })
    ).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "Gold" })).toHaveAttribute(
      "aria-pressed",
      "false"
    );
  });

  it("still allows add to cart when the upload fails (storage degrades gracefully)", async () => {
    upload.mockRejectedValue(new Error("storage disabled"));
    renderForm();

    selectPhoto();

    const cta = await screen.findByRole("button", { name: /add to cart — \$49/i });
    expect(cta).toBeEnabled();

    fireEvent.click(cta);
    confirmAdd();

    await waitFor(() => {
      const cart = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]");
      expect(cart).toHaveLength(1);
      expect(cart[0]).toMatchObject({ slug: "collar-tags", photo: "buddy.png" });
      expect(cart[0].photoUrl).toBeUndefined();
    });
  });
});

describe("ProductBuyForm — design experience", () => {
  const product = () => screen.getByTestId("product");
  const skipRadio = (scope: HTMLElement = product()) =>
    within(scope).getByRole("radio", { name: /Leave It to Us/ });
  const previewRadio = (scope: HTMLElement = product()) =>
    within(scope).getByRole("radio", { name: /Design with Us/ });
  const cartItems = () =>
    JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]") as { id: string }[];
  const storedMode = () => localStorage.getItem(DESIGN_MODE_KEY);

  const line = (slug: string) => ({
    id: `${slug}-Gold`,
    slug,
    name: slug,
    metal: "Gold",
    price: 59,
    qty: 1,
  });

  function seedCart(mode: "preview" | "skip", slugs = ["charm"]) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(slugs.map(line)));
    localStorage.setItem(DESIGN_MODE_KEY, mode);
  }

  // Picks a photo and clicks Add to Cart (without answering any popup).
  async function clickAdd() {
    selectPhoto();
    fireEvent.click(
      await screen.findByRole("button", { name: /add to cart — \$49/i })
    );
  }

  // Waits for the add to finish (the form clears its photo on success).
  async function added() {
    await waitFor(() =>
      expect(screen.queryByText("buddy.png")).not.toBeInTheDocument()
    );
  }

  // Cart controls standing in for the cart drawer.
  function CartControls() {
    const { items, removeItem } = useCart();
    return (
      <div data-testid="cart">
        <DesignModeOption idPrefix="cart" />
        {items.map((i) => (
          <button key={i.id} type="button" onClick={() => removeItem(i.id)}>
            remove {i.id}
          </button>
        ))}
      </div>
    );
  }

  beforeEach(() => {
    upload.mockResolvedValue({ url: "https://blob.example/buddy.png" });
  });

  describe("default selection", () => {
    it("defaults to Design with Us when the cart is empty", () => {
      renderForm();
      expect(previewRadio()).toBeChecked();
      expect(skipRadio()).not.toBeChecked();
    });

    it("ignores a stale stored Leave It to Us when the cart is empty", () => {
      localStorage.setItem(DESIGN_MODE_KEY, "skip");
      renderForm();
      expect(previewRadio()).toBeChecked();
    });

    it("defaults to the cart's Design Experience when the cart has items", () => {
      seedCart("skip");
      renderForm();
      expect(skipRadio()).toBeChecked();
      expect(previewRadio()).not.toBeChecked();
    });

    it("follows the cart live when its Design Experience is edited in the cart", () => {
      seedCart("preview");
      renderForm(<CartControls />);
      const cart = screen.getByTestId("cart");

      fireEvent.click(skipRadio(cart));
      expect(skipRadio()).toBeChecked();

      fireEvent.click(previewRadio(cart));
      expect(previewRadio()).toBeChecked();
    });
  });

  it("switching options shows no popup and leaves the cart alone", () => {
    seedCart("preview");
    renderForm();
    fireEvent.click(skipRadio());
    fireEvent.click(previewRadio());
    fireEvent.click(skipRadio());
    expect(skipRadio()).toBeChecked();
    expect(dialog()).not.toHaveAttribute("open");
    expect(storedMode()).toBe("preview");
  });

  describe("empty cart", () => {
    it("confirms on Add to Cart even for the default Design with Us, then adds", async () => {
      renderForm();
      await clickAdd();

      expect(dialog()).toHaveAttribute("open");
      expect(dialog()).toHaveTextContent(
        "Design with Us for your whole order?"
      );
      expect(dialog()).toHaveTextContent(/preview each design/);
      expect(dialog()).toHaveTextContent(/every item in your order/);
      // Nothing is added until confirmed.
      expect(cartItems()).toHaveLength(0);

      confirmAdd();
      await added();
      expect(cartItems()).toHaveLength(1);
      expect(storedMode()).toBe("preview");
      expect(dialog()).not.toHaveAttribute("open");
    });

    it("confirming Leave It to Us sets it on the cart and adds the item", async () => {
      renderForm();
      fireEvent.click(skipRadio());
      await clickAdd();
      expect(dialog()).toHaveTextContent(
        "Leave It to Us for your whole order?"
      );
      confirmAdd();
      await added();
      expect(cartItems()).toHaveLength(1);
      expect(storedMode()).toBe("skip");
      expect(skipRadio()).toBeChecked();
    });

    it("cancel adds nothing", async () => {
      renderForm();
      fireEvent.click(skipRadio());
      await clickAdd();
      fireEvent.click(within(dialog()).getByRole("button", { name: "Go back" }));

      expect(dialog()).not.toHaveAttribute("open");
      expect(cartItems()).toHaveLength(0);
      expect(storedMode()).toBe("preview");
      // The form keeps the customer's photo and selection to try again.
      expect(screen.getByText("buddy.png")).toBeInTheDocument();
      expect(skipRadio()).toBeChecked();
    });
  });

  describe("cart has items", () => {
    it("adds without a popup when the selection matches the cart's", async () => {
      seedCart("skip");
      renderForm();
      await clickAdd();
      await added();
      expect(dialog()).not.toHaveAttribute("open");
      expect(cartItems()).toHaveLength(2);
      expect(storedMode()).toBe("skip");
    });

    it("confirming a different selection switches the whole cart and adds the item", async () => {
      seedCart("skip");
      renderForm();
      fireEvent.click(previewRadio());
      await clickAdd();

      expect(dialog()).toHaveAttribute("open");
      expect(dialog()).toHaveTextContent(
        "Switch your whole order to Design with Us?"
      );
      expect(dialog()).toHaveTextContent(/every item in your cart/);
      expect(cartItems()).toHaveLength(1);

      fireEvent.click(
        within(dialog()).getByRole("button", { name: "Switch and add to cart" })
      );
      await added();
      expect(cartItems()).toHaveLength(2);
      expect(storedMode()).toBe("preview");
    });

    it("cancelling a different selection keeps the cart unchanged and adds nothing", async () => {
      seedCart("preview");
      renderForm();
      fireEvent.click(skipRadio());
      await clickAdd();
      expect(dialog()).toHaveTextContent(
        "Switch your whole order to Leave It to Us?"
      );
      expect(dialog()).toHaveTextContent(/no design preview or revisions/);

      fireEvent.click(within(dialog()).getByRole("button", { name: "Go back" }));
      expect(dialog()).not.toHaveAttribute("open");
      expect(cartItems()).toHaveLength(1);
      expect(storedMode()).toBe("preview");
    });
  });

  describe("removing items", () => {
    it("resets to Design with Us when the last item is removed", () => {
      seedCart("skip");
      renderForm(<CartControls />);
      expect(skipRadio()).toBeChecked();

      act(() => {
        fireEvent.click(screen.getByRole("button", { name: "remove charm-Gold" }));
      });
      expect(cartItems()).toHaveLength(0);
      expect(storedMode()).toBe("preview");
      expect(previewRadio()).toBeChecked();
    });

    it("keeps the cart's Design Experience while other items remain", () => {
      seedCart("skip", ["charm", "pendant"]);
      renderForm(<CartControls />);

      act(() => {
        fireEvent.click(screen.getByRole("button", { name: "remove charm-Gold" }));
      });
      expect(cartItems()).toHaveLength(1);
      expect(storedMode()).toBe("skip");
      expect(skipRadio()).toBeChecked();
    });
  });
});
