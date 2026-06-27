import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { CartProvider } from "@/components/context/CartContext";
import { ProductBuyForm } from "@/components/ProductBuyForm";

// Control the Blob upload from each test: resolve it to assert the "saved"
// flow, or leave it pending to assert the in-flight (disabled) state.
const upload = vi.fn();
vi.mock("@vercel/blob/client", () => ({
  upload: (...args: unknown[]) => upload(...args),
}));

const STORAGE_KEY = "tailtelier-cart";

function renderForm() {
  return render(
    <CartProvider>
      <ProductBuyForm
        slug="collar-tags"
        name="Pet Collar Tags"
        price={49}
        metals={["Stainless steel", "Gold"]}
      />
    </CartProvider>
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
