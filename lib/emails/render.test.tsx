import { describe, it, expect } from "vitest";
import { render } from "@react-email/render";
import {
  OrderConfirmationEmail,
  formatOrderNumber,
} from "@/lib/emails/order-confirmation";
import { OrderShippedEmail } from "@/lib/emails/order-shipped";
import { OrderInProductionEmail } from "@/lib/emails/order-in-production";
import { OrderCancelledEmail } from "@/lib/emails/order-cancelled";
import type { OrderItem } from "@/lib/db/schema";

// Regression guard for the "b is not a function" failure: handing Resend a
// React element made it render via the *browser* build of @react-email/render,
// which calls react-dom/server.renderToReadableStream — undefined in the Node
// runtime. lib/email.ts now renders to HTML/text itself with the node build
// (which falls back to renderToPipeableStream). These tests exercise that exact
// render path and would fail if a dependency bump reintroduced a broken render.

const items: OrderItem[] = [
  { name: "Pet Pendant", metal: "14k Gold", quantity: 2, unitAmount: 5000 },
];

describe("rendering transactional emails (sendEmail's path)", () => {
  it("renders the order confirmation to HTML and plain text", async () => {
    const el = OrderConfirmationEmail({
      orderRef: "cs_test_123",
      customerName: "Tony Lin",
      customerEmail: "tonylin0826@gmail.com",
      placedAt: 1719230400,
      orderUrl: "https://example.com/orders/1",
      items,
      amountTotal: 10000,
      currency: "usd",
      shipping: null,
      logoUrl: "https://example.com/logo.png",
    });

    const [html, text] = await Promise.all([
      render(el),
      render(el, { plainText: true }),
    ]);

    expect(html).toContain("Order confirmed");
    expect(html).toContain("Pet Pendant");
    expect(html).toContain("$100.00");
    expect(text).toContain("Pet Pendant");
    // The brand title renders as the hosted logo image, not the text wordmark.
    expect(html).toContain("https://example.com/logo.png");
  });

  it("renders the order shipped email to HTML and plain text", async () => {
    const el = OrderShippedEmail({
      orderRef: "cs_test_123",
      customerName: "Tony Lin",
      orderUrl: "https://example.com/orders/1",
      trackingUrl: "https://carrier.example/track/XYZ",
      logoUrl: "https://example.com/logo.png",
    });

    const [html, text] = await Promise.all([
      render(el),
      render(el, { plainText: true }),
    ]);

    expect(html).toContain("Your order has shipped");
    expect(html).toContain("Track your shipment");
    expect(text).toContain("on its way");
    // The brand title renders as the hosted logo image, not the text wordmark.
    expect(html).toContain("https://example.com/logo.png");
  });

  it("renders the in-production email to HTML and plain text", async () => {
    const el = OrderInProductionEmail({
      orderRef: "a1b2c3d4-1111-2222-3333-444455556666",
      customerName: "Tony Lin",
      orderUrl: "https://example.com/orders/1",
      logoUrl: "https://example.com/logo.png",
    });

    const [html, text] = await Promise.all([
      render(el),
      render(el, { plainText: true }),
    ]);

    expect(html).toContain("crafting your piece");
    // Short, friendly order number, matching the other emails.
    expect(html).toContain("#a1b2c3d4");
    expect(text).toContain("in production");
    expect(html).toContain("https://example.com/logo.png");
  });

  it("renders the cancellation email with the refund line when refunded", async () => {
    const el = OrderCancelledEmail({
      orderRef: "cs_test_123",
      customerName: "Tony Lin",
      orderUrl: "https://example.com/orders/1",
      refunded: true,
      amountTotal: 10000,
      currency: "usd",
      logoUrl: "https://example.com/logo.png",
    });

    const [html, text] = await Promise.all([
      render(el),
      render(el, { plainText: true }),
    ]);

    expect(html).toContain("Your order has been cancelled");
    // The refund line spells out the returned amount.
    expect(html).toContain("$100.00");
    expect(html).toContain("refunded");
    expect(text).toContain("cancelled");
    expect(html).toContain("https://example.com/logo.png");
  });

  it("omits the refund line when no refund was issued", async () => {
    const el = OrderCancelledEmail({
      orderRef: "cs_test_123",
      customerName: "Tony Lin",
      orderUrl: "https://example.com/orders/1",
      refunded: false,
      amountTotal: 10000,
      currency: "usd",
    });

    const html = await render(el);

    expect(html).toContain("Your order has been cancelled");
    // No refund => no refunded-amount line.
    expect(html).not.toContain("$100.00");
    expect(html).not.toContain("refunded");
  });

  it("shows a UUID order ref as a short #<segment> number and the view-order CTA", async () => {
    const el = OrderConfirmationEmail({
      orderRef: "a1b2c3d4-1111-2222-3333-444455556666",
      customerEmail: "tonylin0826@gmail.com",
      orderUrl: "https://tailtelier.com/orders/a1b2c3d4-1111-2222-3333-444455556666",
      items,
      amountTotal: 10000,
      currency: "usd",
      shipping: null,
    });
    const html = await render(el);

    // Friendly, short order number for display.
    expect(html).toContain("#a1b2c3d4");
    // The "View your order" CTA links to the order page.
    expect(html).toContain("View your order");
    expect(html).toContain(
      "https://tailtelier.com/orders/a1b2c3d4-1111-2222-3333-444455556666"
    );
  });
});

describe("formatOrderNumber", () => {
  it("renders a UUID as a short #<first-segment> reference", () => {
    expect(formatOrderNumber("a1b2c3d4-1111-2222-3333-444455556666")).toBe(
      "#a1b2c3d4"
    );
  });

  it("shows a non-UUID ref (e.g. a Stripe session id) verbatim", () => {
    expect(formatOrderNumber("cs_test_123")).toBe("cs_test_123");
  });
});
