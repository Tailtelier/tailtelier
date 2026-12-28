import { describe, it, expect } from "vitest";
import { TRPCError } from "@trpc/server";
import {
  checkoutItemSchema,
  checkoutInputSchema,
  resolveCheckoutOrigin,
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

describe("resolveCheckoutOrigin", () => {
  it("prefers NEXT_PUBLIC_SITE_URL over Vercel URLs and strips trailing slashes/paths", () => {
    expect(
      resolveCheckoutOrigin({
        NEXT_PUBLIC_SITE_URL: "https://www.tailtelier.com/shop/",
        VERCEL_BRANCH_URL: "tailtelier-git-main-tailtelier.vercel.app",
        VERCEL_URL: "tailtelier-abc123-tailtelier.vercel.app",
        NODE_ENV: "production",
      })
    ).toBe("https://www.tailtelier.com");
  });

  it("uses VERCEL_BRANCH_URL on preview deployments when NEXT_PUBLIC_SITE_URL is unset", () => {
    expect(
      resolveCheckoutOrigin({
        NEXT_PUBLIC_SITE_URL: undefined,
        VERCEL_BRANCH_URL: "tailtelier-git-feat-x-tailtelier.vercel.app",
        VERCEL_URL: "tailtelier-abc123-tailtelier.vercel.app",
        NODE_ENV: "production",
      })
    ).toBe("https://tailtelier-git-feat-x-tailtelier.vercel.app");
  });

  it("falls back to VERCEL_URL when NEXT_PUBLIC_SITE_URL and VERCEL_BRANCH_URL are unset", () => {
    expect(
      resolveCheckoutOrigin({
        NEXT_PUBLIC_SITE_URL: undefined,
        VERCEL_BRANCH_URL: undefined,
        VERCEL_URL: "tailtelier-abc123-tailtelier.vercel.app",
        NODE_ENV: "production",
      })
    ).toBe("https://tailtelier-abc123-tailtelier.vercel.app");
  });

  it("ignores malformed or unsafe configured URLs and hostnames", () => {
    expect(
      resolveCheckoutOrigin({
        NEXT_PUBLIC_SITE_URL: "javascript:alert(1)",
        VERCEL_BRANCH_URL: "evil.example/path",
        VERCEL_URL: "user@evil.example",
        NODE_ENV: "development",
      })
    ).toBe("http://localhost:4321");

    expect(
      resolveCheckoutOrigin({
        NEXT_PUBLIC_SITE_URL: "https://user:pass@tailtelier.com",
        VERCEL_BRANCH_URL: undefined,
        VERCEL_URL: undefined,
        NODE_ENV: "development",
      })
    ).toBe("http://localhost:4321");
  });

  it("fails closed in production when no trusted origin is configured", () => {
    expect(() =>
      resolveCheckoutOrigin({
        NEXT_PUBLIC_SITE_URL: undefined,
        VERCEL_BRANCH_URL: undefined,
        VERCEL_URL: undefined,
        NODE_ENV: "production",
      })
    ).toThrow(TRPCError);

    try {
      resolveCheckoutOrigin({
        NEXT_PUBLIC_SITE_URL: undefined,
        VERCEL_BRANCH_URL: undefined,
        VERCEL_URL: undefined,
        NODE_ENV: "production",
      });
    } catch (err) {
      expect(err).toBeInstanceOf(TRPCError);
      expect((err as TRPCError).code).toBe("PRECONDITION_FAILED");
    }
  });

  it("falls back to http://localhost:4321 outside production when unset", () => {
    expect(
      resolveCheckoutOrigin({
        NEXT_PUBLIC_SITE_URL: undefined,
        VERCEL_BRANCH_URL: undefined,
        VERCEL_URL: undefined,
        NODE_ENV: "development",
      })
    ).toBe("http://localhost:4321");
  });
});
