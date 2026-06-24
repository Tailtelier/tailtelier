import type Stripe from "stripe";
import { and, eq } from "drizzle-orm";
import { getDb } from "./index";
import { orders, type NewOrder, type Order, type OrderItem } from "./schema";
import { env } from "@/lib/env";

// Persist a completed Checkout Session as an order.
//
// Idempotent: keyed on the Stripe session id, so Stripe's webhook retries
// won't create duplicates. Best-effort: if no database is configured we skip
// silently so Stripe-only deployments keep working.
//
// The webhook event's session object does not include line items, so we
// retrieve them (and customer details) from the API before persisting.
export async function recordOrderFromSession(
  stripe: Stripe,
  sessionId: string
): Promise<void> {
  if (!env.DATABASE_URL) {
    console.info(
      "[orders] DATABASE_URL not set — skipping order persistence."
    );
    return;
  }

  const session = await stripe.checkout.sessions.retrieve(sessionId, {
    expand: ["line_items", "customer_details", "shipping_details"],
  });

  const items: OrderItem[] =
    session.line_items?.data.map((line) => ({
      name: line.description ?? "Item",
      quantity: line.quantity ?? 1,
      unitAmount: line.price?.unit_amount ?? 0,
    })) ?? [];

  // `shipping_details` is present on Checkout Sessions but not yet in some
  // Stripe type versions; read it defensively.
  const shipping = (session as { shipping_details?: Stripe.Checkout.Session["customer_details"] })
    .shipping_details;

  const order: NewOrder = {
    stripeSessionId: session.id,
    stripePaymentIntentId:
      typeof session.payment_intent === "string"
        ? session.payment_intent
        : (session.payment_intent?.id ?? null),
    email: session.customer_details?.email ?? null,
    // New orders await the customer's confirmation of engraving details before
    // we begin crafting. The customer confirms via the order page conversation.
    status: "pending",
    amountTotal: session.amount_total ?? null,
    currency: session.currency ?? null,
    items,
    shipping: shipping
      ? {
          name: shipping.name,
          address: shipping.address
            ? {
                line1: shipping.address.line1,
                line2: shipping.address.line2,
                city: shipping.address.city,
                state: shipping.address.state,
                postalCode: shipping.address.postal_code,
                country: shipping.address.country,
              }
            : null,
        }
      : null,
  };

  await getDb().insert(orders).values(order).onConflictDoNothing({
    target: orders.stripeSessionId,
  });

  console.info(`[orders] Recorded order for session ${session.id}`);
}

// Fetch a single order by its UUID. The UUID doubles as an unguessable
// capability token for the customer-facing order page, so no other auth is
// required to view it. Returns null when not found.
export async function getOrderById(id: string): Promise<Order | null> {
  const rows = await getDb()
    .select()
    .from(orders)
    .where(eq(orders.id, id))
    .limit(1);
  return rows[0] ?? null;
}

// Look up the order recorded for a given Stripe Checkout Session. Used by the
// success page to link the customer to their order page. Returns null when the
// webhook has not yet recorded the order (or there is no database).
export async function getOrderBySessionId(
  stripeSessionId: string
): Promise<Order | null> {
  const rows = await getDb()
    .select()
    .from(orders)
    .where(eq(orders.stripeSessionId, stripeSessionId))
    .limit(1);
  return rows[0] ?? null;
}

// Move a pending order to "confirmed". Guarded so the transition only applies
// to orders that are still pending — returns the updated order, or null if the
// order does not exist or was not in the pending state.
export async function confirmOrder(id: string): Promise<Order | null> {
  const rows = await getDb()
    .update(orders)
    .set({ status: "confirmed" })
    .where(and(eq(orders.id, id), eq(orders.status, "pending")))
    .returning();
  return rows[0] ?? null;
}
