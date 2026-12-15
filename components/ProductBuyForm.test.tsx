import { describe, it, expect, beforeAll, beforeEach, vi } from "vitest";
import { screen, fireEvent, waitFor, within } from "@testing-library/react";
import { renderWithProviders } from "@/lib/test/intl-render";
import { ProductBuyForm } from "@/components/ProductBuyForm";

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

function renderForm() {
  return renderWithProviders(
    <ProductBuyForm
      slug="collar-tags"
      name="Pet Collar Tags"
      price={49}
      metals={["Stainless steel", "Gold"]}
    />
  );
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

    await waitFor(() => {
      const cart = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]");
      expect(cart).toHaveLength(1);
      expect(cart[0]).toMatchObject({ slug: "collar-tags", photo: "buddy.png" });
      expect(cart[0].photoUrl).toBeUndefined();
    });
  });
});

describe("ProductBuyForm — design experience", () => {
  const skipRadio = () => screen.getByRole("radio", { name: /Leave It to Us/ });
  const previewRadio = () =>
    screen.getByRole("radio", { name: /Design with Us/ });
  const dialog = () => screen.getByRole("dialog", { hidden: true });

  function seedCart(mode: "preview" | "skip") {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify([
        {
          id: "charm-Gold",
          slug: "charm",
          name: "Charm",
          metal: "Gold",
          price: 59,
          qty: 1,
        },
      ])
    );
    localStorage.setItem(DESIGN_MODE_KEY, mode);
  }

  async function addToCart() {
    selectPhoto();
    fireEvent.click(
      await screen.findByRole("button", { name: /add to cart — \$49/i })
    );
    await waitFor(() =>
      expect(screen.queryByText("buddy.png")).not.toBeInTheDocument()
    );
  }

  beforeEach(() => {
    upload.mockResolvedValue({ url: "https://blob.example/buddy.png" });
  });

  it("defaults to Design with Us, ignoring a stored Leave It to Us choice", () => {
    seedCart("skip");
    renderForm();
    expect(previewRadio()).toBeChecked();
    expect(skipRadio()).not.toBeChecked();
  });

  it("writes the chosen experience to the cart on add, then resets the page", async () => {
    renderForm();
    fireEvent.click(skipRadio());
    fireEvent.click(
      within(dialog()).getByRole("button", { name: "Leave it to us" })
    );
    // Not in the cart until the product is added.
    expect(localStorage.getItem(DESIGN_MODE_KEY)).toBe("preview");

    await addToCart();
    expect(localStorage.getItem(DESIGN_MODE_KEY)).toBe("skip");
    expect(previewRadio()).toBeChecked();
  });

  it("keeps the cart's Leave It to Us when the default is left untouched", async () => {
    seedCart("skip");
    renderForm();
    await addToCart();
    expect(localStorage.getItem(DESIGN_MODE_KEY)).toBe("skip");
  });

  it("switches the cart to Design with Us only after confirming the warning", async () => {
    seedCart("skip");
    renderForm();
    fireEvent.click(previewRadio());
    expect(dialog()).toHaveAttribute("open");
    fireEvent.click(
      within(dialog()).getByRole("button", { name: "Design with Us" })
    );
    // Still unchanged until added.
    expect(localStorage.getItem(DESIGN_MODE_KEY)).toBe("skip");

    await addToCart();
    expect(localStorage.getItem(DESIGN_MODE_KEY)).toBe("preview");
  });

  it("starts a new order from the page's default when the cart is empty", async () => {
    // Items removed one by one can leave a stale choice behind.
    localStorage.setItem(DESIGN_MODE_KEY, "skip");
    renderForm();
    await addToCart();
    expect(localStorage.getItem(DESIGN_MODE_KEY)).toBe("preview");
  });
});
