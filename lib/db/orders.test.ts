import { describe, it, expect, vi, beforeEach } from "vitest";
import type Stripe from "stripe";

// recordOrderFromSession touches the validated env, the (lazy) database, the
// email sender and the confirmation template. Mock all of them so the test
// exercises only the session → order mapping. A mutable holder lets each case
// tweak env and inspect what got inserted.
const mocks = vi.hoisted(() => ({
  env: {
    DATABASE_URL: "postgres://test" as string | undefined,
    NEXT_PUBLIC_SITE_URL: "https://tailtelier.com" as string | undefined,
  },
  sendEmail: vi.fn(),
  // Captures the value object passed to db.insert(...).values(...).
  insertedValues: [] as Array<Record<string, unknown>>,
  // What the insert's .returning() resolves to — non-empty means "new order".
  returningResult: [{ id: "order-1" }] as Array<{ id: string }>,
}));

vi.mock("@/lib/env", () => ({ env: mocks.env }));
vi.mock("@/lib/email", () => ({ sendEmail: mocks.sendEmail }));
vi.mock("@/lib/emails/order-confirmation", () => ({
  // Avoid rendering the real React Email component; return a marker instead.
  OrderConfirmationEmail: (props: unknown) => ({ __email: true, props }),
}));
vi.mock("@/lib/db/index", () => ({
  getDb: () => ({
    insert: () => ({
      values: (v: Record<string, unknown>) => {
        mocks.insertedValues.push(v);
        return {
          onConflictDoNothing: () => ({
            returning: async () => mocks.returningResult,
          }),
        };
      },
    }),
  }),
}));

import { recordOrderFromSession } from "@/lib/db/orders";

// A minimal Checkout Session shaped like what the Stripe SDK returns. Callers
// override the bits they care about.
function makeSession(overrides: Record<string, unknown> = {}) {
  return {
    id: "cs_test_123",
    payment_intent: "pi_123",
    customer_details: { email: "buyer@example.com", name: "Buyer" },
    amount_total: 4200,
    currency: "usd",
    created: 1_700_000_000,
    line_items: {
      data: [
        { description: "Collar tag", quantity: 2, price: { unit_amount: 2100 } },
      ],
    },
    collected_information: null,
    ...overrides,
  };
}

// A fake Stripe client whose retrieve() returns the given session. The retrieve
// spy is exposed so tests can assert on the expand params.
function makeStripe(session: ReturnType<typeof makeSession>) {
  const retrieve = vi.fn(
    async (_id: string, _params?: { expand?: string[] }) => session
  );
  const stripe = {
    checkout: { sessions: { retrieve } },
  } as unknown as Stripe;
  return { stripe, retrieve };
}

const addressInput = {
  line1: "1 Main St",
  line2: "Apt 4",
  city: "Springfield",
  state: "IL",
  postal_code: "62704",
  country: "US",
};

const mappedAddress = {
  line1: "1 Main St",
  line2: "Apt 4",
  city: "Springfield",
  state: "IL",
  postalCode: "62704",
  country: "US",
};

beforeEach(() => {
  mocks.env.DATABASE_URL = "postgres://test";
  mocks.env.NEXT_PUBLIC_SITE_URL = "https://tailtelier.com";
  mocks.sendEmail.mockReset();
  mocks.insertedValues.length = 0;
  mocks.returningResult = [{ id: "order-1" }];
});

describe("recordOrderFromSession", () => {
  it("persists a skip order as confirmed (no customer confirmation step)", async () => {
    const session = makeSession({
      metadata: { design_mode: "skip" },
      line_items: {
        data: [
          { description: "Collar tag", quantity: 2, price: { unit_amount: 2100 } },
          { description: "Necklace", quantity: 1, price: { unit_amount: 8900 } },
        ],
      },
    });
    const { stripe } = makeStripe(session);
    await recordOrderFromSession(stripe, "cs_test_123");

    expect(mocks.insertedValues[0]?.designMode).toBe("skip");
    // Skips the customer step, but never jumps to production: only staff move
    // a confirmed order to in_production.
    expect(mocks.insertedValues[0]?.status).toBe("confirmed");
    expect(mocks.insertedValues[0]?.items).toHaveLength(2);
  });

  it("persists a design-preview order", async () => {
    const { stripe } = makeStripe(
      makeSession({ metadata: { design_mode: "preview" } })
    );
    await recordOrderFromSession(stripe, "cs_test_123");
    expect(mocks.insertedValues[0]?.designMode).toBe("preview");
    expect(mocks.insertedValues[0]?.status).toBe("pending");
  });

  it("leaves the $0 design-option summary line out of the order's items", async () => {
    const session = makeSession({
      metadata: {
        design_mode: "skip",
        design_line_index: "2",
        photo_name_1: "luna.jpg",
      },
      line_items: {
        data: [
          { description: "Collar tag", quantity: 1, price: { unit_amount: 4900 } },
          { description: "Necklace", quantity: 2, price: { unit_amount: 6900 } },
          {
            description: "Design option: Leave It to Us",
            quantity: 1,
            price: { unit_amount: 0 },
          },
        ],
      },
    });
    const { stripe } = makeStripe(session);
    await recordOrderFromSession(stripe, "cs_test_123");

    const items = mocks.insertedValues[0]?.items as Array<Record<string, unknown>>;
    expect(items.map((i) => i.name)).toEqual(["Collar tag", "Necklace"]);
    // Photo metadata still lines up with the right product.
    expect(items[1]?.photo).toBe("luna.jpg");
  });

  it("defaults sessions without the choice (pre-feature checkouts) to preview", async () => {
    const { stripe } = makeStripe(makeSession());
    await recordOrderFromSession(stripe, "cs_test_123");
    expect(mocks.insertedValues[0]?.designMode).toBe("preview");
    expect(mocks.insertedValues[0]?.status).toBe("pending");
  });

  it("expands only line_items, never the removed shipping_details field", async () => {
    const { stripe, retrieve } = makeStripe(makeSession());
    await recordOrderFromSession(stripe, "cs_test_123");

    expect(retrieve).toHaveBeenCalledWith("cs_test_123", {
      expand: ["line_items"],
    });
    // Regression guard: expanding shipping_details errors ("This property
    // cannot be expanded") on current Stripe API versions.
    expect(retrieve.mock.calls[0]?.[1]?.expand ?? []).not.toContain(
      "shipping_details"
    );
  });

  it("reads shipping from collected_information.shipping_details (current API)", async () => {
    const session = makeSession({
      collected_information: {
        shipping_details: { name: "Buyer", address: addressInput },
      },
    });
    const { stripe } = makeStripe(session);
    await recordOrderFromSession(stripe, "cs_test_123");

    expect(mocks.insertedValues[0]?.shipping).toEqual({
      name: "Buyer",
      address: mappedAddress,
    });
  });

  it("falls back to the legacy top-level shipping_details", async () => {
    const session = makeSession({
      collected_information: null,
      shipping_details: { name: "Legacy Buyer", address: addressInput },
    });
    const { stripe } = makeStripe(session);
    await recordOrderFromSession(stripe, "cs_test_123");

    expect(mocks.insertedValues[0]?.shipping).toEqual({
      name: "Legacy Buyer",
      address: mappedAddress,
    });
  });

  it("records null shipping when neither shape is present", async () => {
    const { stripe } = makeStripe(makeSession());
    await recordOrderFromSession(stripe, "cs_test_123");
    expect(mocks.insertedValues[0]?.shipping).toBeNull();
  });

  it("maps line items and core order fields from the session", async () => {
    const { stripe } = makeStripe(makeSession());
    await recordOrderFromSession(stripe, "cs_test_123");

    const order = mocks.insertedValues[0];
    expect(order).toMatchObject({
      stripeSessionId: "cs_test_123",
      stripePaymentIntentId: "pi_123",
      email: "buyer@example.com",
      status: "pending",
      amountTotal: 4200,
      currency: "usd",
      items: [{ name: "Collar tag", quantity: 2, unitAmount: 2100 }],
    });
  });

  it("sends a confirmation email for a newly recorded order", async () => {
    const { stripe } = makeStripe(makeSession());
    await recordOrderFromSession(stripe, "cs_test_123");

    expect(mocks.sendEmail).toHaveBeenCalledTimes(1);
    expect(mocks.sendEmail.mock.calls[0]?.[0]).toMatchObject({
      to: "buyer@example.com",
    });
  });

  it("does not resend the email when the order already existed", async () => {
    // Empty returning() means onConflictDoNothing skipped the insert.
    mocks.returningResult = [];
    const { stripe } = makeStripe(makeSession());
    await recordOrderFromSession(stripe, "cs_test_123");

    expect(mocks.sendEmail).not.toHaveBeenCalled();
  });

  it("skips persistence (and treats as new) when no database is configured", async () => {
    mocks.env.DATABASE_URL = undefined;
    const { stripe } = makeStripe(makeSession());
    await recordOrderFromSession(stripe, "cs_test_123");

    expect(mocks.insertedValues).toHaveLength(0);
    // No DB to dedupe against → treated as new → email still sent.
    expect(mocks.sendEmail).toHaveBeenCalledTimes(1);
  });
});
