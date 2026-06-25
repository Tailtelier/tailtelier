import { describe, it, expect, beforeEach } from "vitest";
import { render } from "@testing-library/react";
import { CartProvider } from "@/components/context/CartContext";
import { ClearCart } from "@/components/ClearCart";

const STORAGE_KEY = "tailtelier-cart";

const collarTag = {
  id: "collar-tags-Stainless steel",
  slug: "collar-tags",
  name: "Pet Collar Tags",
  metal: "Stainless steel",
  price: 49,
  qty: 2,
};

beforeEach(() => {
  localStorage.clear();
});

describe("ClearCart", () => {
  it("empties a cart that was persisted before the page mounted", () => {
    // Simulates returning from Stripe to /checkout/success with items still in
    // localStorage from before the redirect.
    localStorage.setItem(STORAGE_KEY, JSON.stringify([collarTag]));

    render(
      <CartProvider>
        <ClearCart />
      </CartProvider>
    );

    expect(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]")).toEqual([]);
  });
});
