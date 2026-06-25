import { describe, it, expect } from "vitest";
import { render } from "@react-email/render";
import { OrderConfirmationEmail } from "@/lib/emails/order-confirmation";
import { OrderShippedEmail } from "@/lib/emails/order-shipped";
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
});
