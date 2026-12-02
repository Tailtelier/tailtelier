import { describe, it, expect, vi, beforeEach } from "vitest";

// Exercise checkout.create end to end with Stripe mocked, to assert how the
// order-level design-review choice reaches the Checkout Session.
const mocks = vi.hoisted(() => ({
  create: vi.fn(),
  env: { STRIPE_SECRET_KEY: "sk_test_123" as string | undefined },
}));

vi.mock("@/lib/env", () => ({ env: mocks.env }));
vi.mock("stripe", () => ({
  default: class {
    checkout = { sessions: { create: mocks.create } };
  },
}));

import {
  checkoutInputSchema,
  checkoutRouter,
  designReviewCheckoutNote,
} from "@/lib/trpc/routers/checkout";

const caller = checkoutRouter.createCaller({
  headers: new Headers({ origin: "http://localhost:4321" }),
});

const tag = { slug: "collar-tags", metal: "Stainless steel", qty: 1 };
const twoProducts = [
  { ...tag, photo: "a.jpg", photoUrl: "https://blob.example/a.jpg" },
  { slug: "collar-tags", metal: "Brass", qty: 2, photo: "b.jpg" },
];

beforeEach(() => {
  mocks.create.mockReset();
  mocks.create.mockResolvedValue({ url: "https://checkout.stripe.com/x" });
});

function sessionParams() {
  return mocks.create.mock.calls[0]?.[0];
}

describe("checkoutInputSchema designReview", () => {
  it("defaults to preview when the client omits it (older clients)", () => {
    const parsed = checkoutInputSchema.parse({ items: [tag] });
    expect(parsed.designReview).toBe("preview");
  });

  it("rejects an unknown mode", () => {
    expect(
      checkoutInputSchema.safeParse({ items: [tag], designReview: "maybe" })
        .success
    ).toBe(false);
  });
});

describe("checkout.create — design review", () => {
  it("records skip as order-level metadata for a multi-product cart", async () => {
    await caller.create({ items: twoProducts, designReview: "skip" });
    const params = sessionParams();
    expect(params.metadata.design_review).toBe("skip");
    // Per-line photo metadata is still carried alongside it.
    expect(params.metadata.photo_url_0).toBe("https://blob.example/a.jpg");
    expect(params.metadata.photo_name_1).toBe("b.jpg");
    // Two products plus the $0 design-option line, listed last.
    expect(params.line_items).toHaveLength(3);
    expect(params.metadata.design_line_index).toBe("2");
  });

  it("lists the design option as a $0 line in Stripe's order summary", async () => {
    await caller.create({ items: twoProducts, designReview: "skip" });
    const last = sessionParams().line_items.at(-1);
    expect(last.quantity).toBe(1);
    expect(last.price_data.unit_amount).toBe(0);
    expect(last.price_data.product_data).toEqual({
      name: "Design option: Leave It to Us",
      description: "Design confirmation skipped",
    });
  });

  it("names Design with Us in the summary line, localized", async () => {
    await caller.create({ items: [tag], locale: "zh-TW" });
    const last = sessionParams().line_items.at(-1);
    expect(last.price_data.product_data.name).toBe("設計方式：與我們一起設計");
  });

  it("names Leave It to Us on the Stripe page, above shipping and by the pay button", async () => {
    await caller.create({ items: twoProducts, designReview: "skip" });
    const { custom_text } = sessionParams();
    expect(custom_text.shipping_address.message).toMatch(/Leave It to Us/);
    expect(custom_text.shipping_address.message).toMatch(/confirmation skipped/);
    expect(custom_text.submit.message).toBe(custom_text.shipping_address.message);
  });

  it("states on the Stripe page that a design preview is included", async () => {
    await caller.create({ items: [tag] });
    const params = sessionParams();
    expect(params.metadata.design_review).toBe("preview");
    expect(params.custom_text.shipping_address.message).toMatch(
      /Design with Us/
    );
    expect(params.custom_text.submit.message).toMatch(/Design with Us/);
  });

  it("localizes the Stripe note", async () => {
    await caller.create({ items: [tag], designReview: "skip", locale: "zh-TW" });
    expect(sessionParams().custom_text.submit.message).toBe(
      designReviewCheckoutNote("skip", "zh-TW")
    );
    expect(sessionParams().custom_text.submit.message).toMatch(/交給我們/);
    expect(sessionParams().custom_text.shipping_address.message).toMatch(
      /已跳過設計確認/
    );
  });

  it("keeps the metadata within Stripe's 50-key limit on a large cart", async () => {
    const many = Array.from({ length: 40 }, (_, i) => ({
      ...tag,
      photo: `p${i}.jpg`,
      photoUrl: `https://blob.example/${i}.jpg`,
    }));
    await caller.create({ items: many, designReview: "skip" });
    const { metadata } = sessionParams();
    expect(Object.keys(metadata).length).toBeLessThanOrEqual(50);
    expect(metadata.design_review).toBe("skip");
  });

  it("keeps the Stripe note within the 1200-char custom_text limit", () => {
    for (const locale of ["en", "es", "zh-TW"] as const) {
      for (const mode of ["preview", "skip"] as const) {
        expect(designReviewCheckoutNote(mode, locale).length).toBeLessThan(1200);
      }
    }
  });
});
