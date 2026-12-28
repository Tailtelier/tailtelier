import { describe, it, expect, vi, beforeEach } from "vitest";
import { TRPCError } from "@trpc/server";

// Exercise checkout.create end to end with Stripe mocked, to assert how the
// order-level design-mode choice and redirect URLs reach the Checkout Session.
const mocks = vi.hoisted(() => ({
  create: vi.fn(),
  env: {
    STRIPE_SECRET_KEY: "sk_test_123" as string | undefined,
    NEXT_PUBLIC_SITE_URL: undefined as string | undefined,
    NODE_ENV: "test" as string | undefined,
    VERCEL_BRANCH_URL: undefined as string | undefined,
    VERCEL_URL: undefined as string | undefined,
    VERCEL_ENV: undefined as string | undefined,
  },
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
  designModeCheckoutNote,
} from "@/lib/trpc/routers/checkout";

const caller = checkoutRouter.createCaller({
  headers: new Headers({ origin: "http://localhost:4321" }),
});

const tag = { slug: "collar-tags", metal: "Stainless steel", qty: 1 };
const blobOrigin = "https://store.public.blob.vercel-storage.com";
const twoProducts = [
  { ...tag, photo: "a.jpg", photoUrl: `${blobOrigin}/a.jpg` },
  { slug: "collar-tags", metal: "Brass", qty: 2, photo: "b.jpg" },
];

beforeEach(() => {
  mocks.create.mockReset();
  mocks.create.mockResolvedValue({ url: "https://checkout.stripe.com/x" });
  mocks.env.STRIPE_SECRET_KEY = "sk_test_123";
  mocks.env.NEXT_PUBLIC_SITE_URL = undefined;
  mocks.env.NODE_ENV = "test";
  mocks.env.VERCEL_BRANCH_URL = undefined;
  mocks.env.VERCEL_URL = undefined;
  mocks.env.VERCEL_ENV = undefined;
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

  it("rejects an item with a non-Blob photoUrl hostname", () => {
    expect(
      checkoutInputSchema.safeParse({
        items: [{ ...tag, photoUrl: "https://evil.example/a.jpg" }],
      }).success
    ).toBe(false);
  });
});

describe("checkout.create — design mode", () => {
  it("records skip as order-level metadata for a multi-product cart", async () => {
    await caller.create({ items: twoProducts, designMode: "skip" });
    const params = sessionParams();
    expect(params.metadata.design_mode).toBe("skip");
    // Per-line photo metadata is still carried alongside it.
    expect(params.metadata.photo_url_0).toBe(`${blobOrigin}/a.jpg`);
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
      photoUrl: `${blobOrigin}/${i}.jpg`,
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
});

describe("checkout.create — redirect origin hardening", () => {
  it("ignores a spoofed Origin header and uses NEXT_PUBLIC_SITE_URL in production", async () => {
    mocks.env.NODE_ENV = "production";
    mocks.env.NEXT_PUBLIC_SITE_URL = "https://www.tailtelier.com/";

    const evilCaller = checkoutRouter.createCaller({
      headers: new Headers({ origin: "https://evil.example" }),
    });
    await evilCaller.create({ items: [tag] });

    const params = sessionParams();
    expect(params.success_url).toBe(
      "https://www.tailtelier.com/checkout/success?session_id={CHECKOUT_SESSION_ID}"
    );
    expect(params.cancel_url).toBe("https://www.tailtelier.com/shop");
  });

  it("ignores a spoofed Origin header and uses VERCEL_BRANCH_URL on preview deployments", async () => {
    mocks.env.NODE_ENV = "production";
    mocks.env.NEXT_PUBLIC_SITE_URL = undefined;
    mocks.env.VERCEL_BRANCH_URL = "tailtelier-git-feat-x-tailtelier.vercel.app";

    const evilCaller = checkoutRouter.createCaller({
      headers: new Headers({ origin: "https://evil.example" }),
    });
    await evilCaller.create({ items: [tag] });

    const params = sessionParams();
    expect(params.success_url).toBe(
      "https://tailtelier-git-feat-x-tailtelier.vercel.app/checkout/success?session_id={CHECKOUT_SESSION_ID}"
    );
    expect(params.cancel_url).toBe(
      "https://tailtelier-git-feat-x-tailtelier.vercel.app/shop"
    );
  });

  it("fails closed in production when no trusted origin is configured", async () => {
    mocks.env.NODE_ENV = "production";
    mocks.env.NEXT_PUBLIC_SITE_URL = undefined;
    mocks.env.VERCEL_BRANCH_URL = undefined;
    mocks.env.VERCEL_URL = undefined;

    const evilCaller = checkoutRouter.createCaller({
      headers: new Headers({ origin: "https://evil.example" }),
    });
    await expect(evilCaller.create({ items: [tag] })).rejects.toSatisfy(
      (err: unknown) =>
        err instanceof TRPCError && err.code === "PRECONDITION_FAILED"
    );
    expect(mocks.create).not.toHaveBeenCalled();
  });

  it("ignores a spoofed Origin header in development and falls back to localhost", async () => {
    mocks.env.NODE_ENV = "development";

    const evilCaller = checkoutRouter.createCaller({
      headers: new Headers({ origin: "https://evil.example" }),
    });
    await evilCaller.create({ items: [tag] });

    const params = sessionParams();
    expect(params.success_url).toBe(
      "http://localhost:4321/checkout/success?session_id={CHECKOUT_SESSION_ID}"
    );
    expect(params.cancel_url).toBe("http://localhost:4321/shop");
  });
});

describe("checkout.create Preview stamp", () => {
  const branchHost = "tailtelier-git-feat-x-tailtelier.vercel.app";

  it("stamps Preview sessions, staying within Stripe's 50 metadata keys", async () => {
    mocks.env.VERCEL_ENV = "preview";
    mocks.env.VERCEL_BRANCH_URL = branchHost;
    const items = Array.from({ length: 30 }, () => twoProducts[0]!);
    await caller.create({ items });
    const { metadata } = sessionParams();
    expect(metadata.preview_deployment).toBe(branchHost);
    expect(Object.keys(metadata)).toHaveLength(50);
  });

  it("does not stamp Production sessions", async () => {
    mocks.env.VERCEL_ENV = "production";
    mocks.env.VERCEL_BRANCH_URL = "tailtelier-git-main-tailtelier.vercel.app";
    await caller.create({ items: twoProducts });
    expect(sessionParams().metadata).not.toHaveProperty("preview_deployment");
  });
});
