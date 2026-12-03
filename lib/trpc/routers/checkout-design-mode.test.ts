import { describe, it, expect, vi, beforeEach } from "vitest";

// Exercise checkout.create end to end with Stripe mocked, to assert how the
// order-level design-mode choice reaches the Checkout Session.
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
  designModeCheckoutImages,
  designModeCheckoutNote,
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

describe("checkoutInputSchema designMode", () => {
  it("defaults to preview when the client omits it (older clients)", () => {
    const parsed = checkoutInputSchema.parse({ items: [tag] });
    expect(parsed.designMode).toBe("preview");
  });

  it("rejects an unknown mode", () => {
    expect(
      checkoutInputSchema.safeParse({ items: [tag], designMode: "maybe" })
        .success
    ).toBe(false);
  });
});

describe("checkout.create — design mode", () => {
  it("records skip as order-level metadata for a multi-product cart", async () => {
    await caller.create({ items: twoProducts, designMode: "skip" });
    const params = sessionParams();
    expect(params.metadata.design_mode).toBe("skip");
    // Per-line photo metadata is still carried alongside it.
    expect(params.metadata.photo_url_0).toBe("https://blob.example/a.jpg");
    expect(params.metadata.photo_name_1).toBe("b.jpg");
    // Two products plus the $0 design-option line, listed last.
    expect(params.line_items).toHaveLength(3);
    expect(params.metadata.design_line_index).toBe("2");
  });

  it("lists the design option as a $0 line in Stripe's order summary", async () => {
    await caller.create({ items: twoProducts, designMode: "skip" });
    const last = sessionParams().line_items.at(-1);
    expect(last.quantity).toBe(1);
    expect(last.price_data.unit_amount).toBe(0);
    expect(last.price_data.product_data).toEqual({
      name: "Included: Leave It to Us",
      description: "Our studio designs and reviews it for you.",
    });
  });

  it("names Design with Us in the summary line, localized", async () => {
    await caller.create({ items: [tag], locale: "zh-TW" });
    const last = sessionParams().line_items.at(-1);
    expect(last.price_data.product_data.name).toBe("已包含：與我們一起設計");
  });

  it("names Leave It to Us on the Stripe page, above shipping and by the pay button", async () => {
    await caller.create({ items: twoProducts, designMode: "skip" });
    const { custom_text } = sessionParams();
    expect(custom_text.shipping_address.message).toMatch(/Leave It to Us/);
    expect(custom_text.shipping_address.message).toMatch(/confirmation skipped/);
    expect(custom_text.submit.message).toBe(custom_text.shipping_address.message);
  });

  it("states on the Stripe page that a design preview is included", async () => {
    await caller.create({ items: [tag] });
    const params = sessionParams();
    expect(params.metadata.design_mode).toBe("preview");
    expect(params.custom_text.shipping_address.message).toMatch(
      /Design with Us/
    );
    expect(params.custom_text.submit.message).toMatch(/Design with Us/);
  });

  it("localizes the Stripe note", async () => {
    await caller.create({ items: [tag], designMode: "skip", locale: "zh-TW" });
    expect(sessionParams().custom_text.submit.message).toBe(
      designModeCheckoutNote("skip", "zh-TW")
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
    await caller.create({ items: many, designMode: "skip" });
    const { metadata } = sessionParams();
    expect(Object.keys(metadata).length).toBeLessThanOrEqual(50);
    expect(metadata.design_mode).toBe("skip");
  });

  it("keeps the Stripe note within the 1200-char custom_text limit", () => {
    for (const locale of ["en", "es", "zh-TW"] as const) {
      for (const mode of ["preview", "skip"] as const) {
        expect(designModeCheckoutNote(mode, locale).length).toBeLessThan(1200);
      }
    }
  });

  it("adds the design icon to the summary line on a public https origin", async () => {
    const live = checkoutRouter.createCaller({
      headers: new Headers({ origin: "https://tailtelier.com" }),
    });
    await live.create({ items: [tag], designMode: "skip" });
    expect(sessionParams().line_items.at(-1).price_data.product_data.images).toEqual([
      "https://tailtelier.com/checkout/leave-it-to-us.png",
    ]);
  });

  it("leaves the icon off where Stripe can't fetch it (localhost, http)", () => {
    expect(designModeCheckoutImages("preview", "http://localhost:4321")).toBeUndefined();
    expect(designModeCheckoutImages("preview", "https://localhost:4321")).toBeUndefined();
    expect(designModeCheckoutImages("preview", "http://example.com")).toBeUndefined();
    expect(designModeCheckoutImages("preview", "not a url")).toBeUndefined();
    expect(designModeCheckoutImages("preview", "https://preview.vercel.app")).toEqual([
      "https://preview.vercel.app/checkout/design-with-us.png",
    ]);
  });
});
