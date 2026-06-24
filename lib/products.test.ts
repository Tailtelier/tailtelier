import { describe, it, expect } from "vitest";
import { products, getProduct } from "@/lib/products";

describe("getProduct", () => {
  it("returns the product matching a known slug", () => {
    const product = getProduct("collar-tags");
    expect(product).toBeDefined();
    expect(product?.slug).toBe("collar-tags");
    expect(product?.name).toBe("Pet Collar Tags");
  });

  it("returns undefined for an unknown slug", () => {
    expect(getProduct("does-not-exist")).toBeUndefined();
  });

  it("looks up every product in the catalog", () => {
    for (const product of products) {
      expect(getProduct(product.slug)).toBe(product);
    }
  });
});

describe("product catalog", () => {
  it("has at least one product", () => {
    expect(products.length).toBeGreaterThan(0);
  });

  it("gives every product the required fields and a non-empty metals list", () => {
    for (const product of products) {
      expect(product.slug).toBeTruthy();
      expect(product.name).toBeTruthy();
      expect(product.tagline).toBeTruthy();
      expect(typeof product.priceFrom).toBe("number");
      expect(product.priceFrom).toBeGreaterThan(0);
      expect(product.description.length).toBeGreaterThan(0);
      expect(product.highlights.length).toBeGreaterThan(0);
      expect(product.metals.length).toBeGreaterThan(0);
    }
  });

  it("uses unique slugs", () => {
    const slugs = products.map((p) => p.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
  });
});
