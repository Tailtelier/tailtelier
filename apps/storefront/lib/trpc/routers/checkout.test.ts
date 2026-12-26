import { describe, it, expect } from "vitest";
import {
  checkoutItemSchema,
  checkoutInputSchema,
} from "@/lib/trpc/routers/checkout";

const validItem = { slug: "collar-tags", metal: "Stainless steel", qty: 1 };

describe("checkoutItemSchema", () => {
  it("accepts a valid item", () => {
    expect(checkoutItemSchema.safeParse(validItem).success).toBe(true);
  });

  it("makes photo optional", () => {
    const withPhoto = checkoutItemSchema.safeParse({
      ...validItem,
      photo: "buddy.jpg",
    });
    expect(withPhoto.success).toBe(true);
  });

  it("accepts a Vercel Blob photoUrl", () => {
    expect(
      checkoutItemSchema.safeParse({
        ...validItem,
        photoUrl: "https://store.public.blob.vercel-storage.com/pet.jpg",
      }).success
    ).toBe(true);
  });

  it.each([
    "javascript:alert(document.cookie)",
    "data:text/html,<script>alert(1)</script>",
    "vbscript:msgbox(1)",
    "http://store.public.blob.vercel-storage.com/pet.jpg",
    "https://example.com/pet.jpg",
    "https://public.blob.vercel-storage.com/pet.jpg",
    "https://store.public.blob.vercel-storage.com.evil.com/pet.jpg",
    "https://evil-public.blob.vercel-storage.com/pet.jpg",
    "https://a.b.public.blob.vercel-storage.com/pet.jpg",
    "https://user:pass@store.public.blob.vercel-storage.com/pet.jpg",
    "https://store.public.blob.vercel-storage.com:8443/pet.jpg",
    "https://store.public.blob.vercel-storage.com/",
  ])("rejects a non-Blob or unsafe photoUrl (%s)", (photoUrl) => {
    expect(
      checkoutItemSchema.safeParse({ ...validItem, photoUrl }).success
    ).toBe(false);
  });

  it("rejects an empty slug or metal", () => {
    expect(checkoutItemSchema.safeParse({ ...validItem, slug: "" }).success).toBe(false);
    expect(checkoutItemSchema.safeParse({ ...validItem, metal: "" }).success).toBe(false);
  });

  it.each([0, -1, 100, 1.5])("rejects an out-of-bounds qty (%s)", (qty) => {
    expect(checkoutItemSchema.safeParse({ ...validItem, qty }).success).toBe(false);
  });

  it("accepts qty at the bounds (1 and 99)", () => {
    expect(checkoutItemSchema.safeParse({ ...validItem, qty: 1 }).success).toBe(true);
    expect(checkoutItemSchema.safeParse({ ...validItem, qty: 99 }).success).toBe(true);
  });
});

describe("checkoutInputSchema", () => {
  it("accepts a cart with at least one item", () => {
    expect(checkoutInputSchema.safeParse({ items: [validItem] }).success).toBe(true);
  });

  it("rejects an empty cart with a friendly message", () => {
    const result = checkoutInputSchema.safeParse({ items: [] });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0]?.message).toBe("Your cart is empty.");
    }
  });
});
