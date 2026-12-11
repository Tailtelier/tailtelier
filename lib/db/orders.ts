import type Stripe from "stripe";
import { and, count, desc, eq, ilike, inArray, isNull, or, sql } from "drizzle-orm";
import { getDb } from "./index";
import { orders, type NewOrder, type Order, type OrderItem } from "./schema";
import { ORDER_STATUSES, canTransition } from "@/lib/orders/status";
import {
  generateOrderNumber,
  normalizeOrderNumber,
} from "@/lib/orders/order-number";
import { readPhotoMetadata } from "@/lib/orders/photo-metadata";
import {
  readDesignLineIndex,
  readDesignModeMetadata,
} from "@/lib/orders/design-mode";
import { env } from "@/lib/env";
import { sendEmail } from "@/lib/email";
import { OrderConfirmationEmail } from "@/lib/emails/order-confirmation";

// Persist a completed Checkout Session as an order and email the customer a
// confirmation.
//
// Idempotent: keyed on the Stripe session id, so Stripe's webhook retries
// won't create duplicates — nor send duplicate confirmation emails (the email
// is gated on the insert actually creating a new row). Best-effort throughout:
// persistence is skipped when no database is configured and email is skipped
// when Resend isn't configured, so Stripe-only deployments keep working.
//
// The webhook event's session object does not include line items, so we
// retrieve them (and customer details) from the API before persisting.
export async function recordOrderFromSession(
  stripe: Stripe,
  sessionId: string
): Promise<void> {
  const session = await stripe.checkout.sessions.retrieve(sessionId, {
    // Only `line_items` needs expanding. `customer_details` is returned inline,
    // and shipping now lives inline under `collected_information.shipping_details`
    // (the old top-level `shipping_details` field was removed in recent API
    // versions, so trying to expand it errors with "cannot be expanded").
    expand: ["line_items"],
  });

  // The $0 "design option" summary line added at checkout isn't a product —
  // leave it out of the order's items (the choice is stored in designMode).
  const designLineIndex = readDesignLineIndex(session.metadata);
  const designMode = readDesignModeMetadata(session.metadata);
  const items: OrderItem[] =
    session.line_items?.data.flatMap((line, i) =>
      i === designLineIndex
        ? []
        : [
            {
              name: line.description ?? "Item",
              quantity: line.quantity ?? 1,
              unitAmount: line.price?.unit_amount ?? 0,
              // Re-attach the uploaded photo we stashed in session metadata at
              // checkout.
              ...readPhotoMetadata(session.metadata, i),
            },
          ]
    ) ?? [];

  // Shipping address lives under `collected_information.shipping_details` in
  // current Stripe API versions; older versions exposed a top-level
  // `shipping_details`. Read both defensively so the order records a shipping
  // address regardless of the API version the SDK negotiates.
  const shipping =
    session.collected_information?.shipping_details ??
    (session as {
      shipping_details?: NonNullable<
        Stripe.Checkout.Session["collected_information"]
      >["shipping_details"];
    }).shipping_details;

  const order: NewOrder = {
    // Mint the short, customer-facing reference up front so it's stored with the
    // order and reused for the email and the order-page link below.
    orderNumber: generateOrderNumber(),
    stripeSessionId: session.id,
    stripePaymentIntentId:
      typeof session.payment_intent === "string"
        ? session.payment_intent
        : (session.payment_intent?.id ?? null),
    email: session.customer_details?.email ?? null,
    // Design-preview orders start pending, awaiting the customer's design
    // confirmation (via the order page conversation). Skip orders have no
    // customer confirmation step, so they start confirmed. Either way, only
    // staff move an order on to in_production — nothing reaches production
    // without the studio's approval.
    status: designMode === "skip" ? "confirmed" : "pending",
    // The customer's order-level design-confirmation choice, carried through
    // Checkout in the session metadata. Missing/unknown → "preview".
    designMode,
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

  // When a database is configured, persist the order and use the insert result
  // to decide whether this is the first time we've seen the session. With no
  // database there's nothing to dedupe against, so we treat it as new.
  let isNewOrder = true;
  // The persisted order's short, customer-facing reference (e.g. "TT-7K3P9-…"),
  // used both as the order number shown in the email and as the order-page link.
  // Null on the database-less path, where there's no order page to link to.
  let orderRef: string | null = null;
  if (env.DATABASE_URL) {
    const inserted = await getDb()
      .insert(orders)
      .values(order)
      .onConflictDoNothing({ target: orders.stripeSessionId })
      .returning({ id: orders.id, orderNumber: orders.orderNumber });
    isNewOrder = inserted.length > 0;
    orderRef = inserted[0]?.orderNumber ?? null;
    console.info(
      isNewOrder
        ? `[orders] Recorded order for session ${session.id}`
        : `[orders] Order for session ${session.id} already recorded — skipping.`
    );
  } else {
    console.info("[orders] DATABASE_URL not set — skipping order persistence.");
  }

  // Send the confirmation exactly once per order. sendEmail() is non-throwing
  // and no-ops when email isn't configured, so this never breaks the webhook.
  if (isNewOrder && order.email) {
    const base = env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "");
    // Link to the customer-facing order page (with its confirmation
    // conversation) when the order was persisted. Without a database there's no
    // order page, so the CTA is simply omitted.
    const orderUrl = base && orderRef ? `${base}/orders/${orderRef}` : null;

    await sendEmail({
      to: order.email,
      subject: "Your Tailtelier order is confirmed ✦",
      react: OrderConfirmationEmail({
        orderRef: orderRef ?? session.id,
        customerName: session.customer_details?.name ?? shipping?.name ?? null,
        customerEmail: order.email,
        placedAt: session.created,
        orderUrl,
        items: order.items as OrderItem[],
        amountTotal: order.amountTotal ?? null,
        currency: order.currency ?? null,
        shipping: order.shipping,
        logoUrl: base ? `${base}/logo.png` : null,
      }),
    });
  }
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

// A UUID, the legacy customer-facing identifier. Older confirmation emails link
// to /orders/<uuid>, so the order page still resolves those.
const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Fetch a single order by its short, customer-facing reference (the order
// number, e.g. "TT-7K3P9QM"). Returns null when not found.
export async function getOrderByNumber(
  orderNumber: string
): Promise<Order | null> {
  const rows = await getDb()
    .select()
    .from(orders)
    .where(eq(orders.orderNumber, orderNumber))
    .limit(1);
  return rows[0] ?? null;
}

// Resolve the public order identifier a customer arrives with — either the short
// order number (the current scheme) or a bare UUID (older email links) — to the
// order. The order number doubles as the access token, so this is the only auth
// the order page needs. Returns null when the input is neither form or no order
// matches.
export async function getOrderByPublicRef(ref: string): Promise<Order | null> {
  const orderNumber = normalizeOrderNumber(ref);
  if (orderNumber) return getOrderByNumber(orderNumber);
  // Guard the UUID path: handing a non-UUID string to the uuid-typed column
  // would raise a Postgres syntax error rather than simply not matching.
  if (UUID_RE.test(ref.trim())) return getOrderById(ref.trim());
  return null;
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

// Customer confirmation: move a pending design-preview order to "confirmed".
// Guarded so the transition only applies to orders that are still pending AND
// where the customer chose to confirm the design themselves — a customer can't
// confirm a "skip" order, whose confirmation belongs to the studio (via the
// admin status flow). Returns the updated order, or null if the order does not
// exist, was not pending, or skipped customer design confirmation.
export async function confirmOrder(id: string): Promise<Order | null> {
  const rows = await getDb()
    .update(orders)
    .set({ status: "confirmed" })
    .where(
      and(
        eq(orders.id, id),
        eq(orders.status, "pending"),
        eq(orders.designMode, "preview")
      )
    )
    .returning();
  return rows[0] ?? null;
}

// Options for the paginated, searchable admin order list.
export type ListOrdersOptions = {
  // Restrict to a single lifecycle status.
  status?: string;
  // Free-text search across the customer email and the order id. Matched
  // case-insensitively as a substring, so a partial email or the short order
  // ref shown in the UI both resolve.
  search?: string;
  // Page size. When omitted, all matching rows are returned (unpaginated).
  limit?: number;
  // Row offset for pagination. Ignored unless `limit` is set.
  offset?: number;
};

// A page of orders plus the total number of rows matching the same filters
// (ignoring limit/offset), so the admin UI can render pagination controls.
export type ListOrdersResult = {
  orders: Order[];
  total: number;
};

// Orders for the studio admin list, newest first. Filtered by status and/or a
// free-text search term, and paginated when a `limit` is supplied. Returns the
// page of rows together with the total match count so the caller can compute
// how many pages exist without a second round-trip from the UI.
export async function listOrders(
  opts: ListOrdersOptions = {}
): Promise<ListOrdersResult> {
  const db = getDb();

  const filters = [];
  if (opts.status) filters.push(eq(orders.status, opts.status));
  if (opts.search) {
    const term = `%${opts.search}%`;
    // Match the customer email, the short order number shown throughout the UI,
    // or the raw UUID (cast to text) for back-compat — all case-insensitive
    // substring matches, so a partial of any of them resolves.
    filters.push(
      or(
        ilike(orders.email, term),
        ilike(orders.orderNumber, term),
        sql`${orders.id}::text ilike ${term}`
      )
    );
  }
  const where = filters.length ? and(...filters) : undefined;

  const page = db
    .select()
    .from(orders)
    .where(where)
    .orderBy(desc(orders.createdAt))
    .$dynamic();
  if (opts.limit != null) page.limit(opts.limit).offset(opts.offset ?? 0);

  // Run the page query and the count in parallel — both share the same WHERE.
  const [rows, totals] = await Promise.all([
    page,
    db.select({ value: count() }).from(orders).where(where),
  ]);

  return { orders: rows, total: totals[0]?.value ?? 0 };
}

// Apply an admin-driven status change. Guarded twice: the caller validates the
// transition against the lifecycle, and the UPDATE's WHERE only matches when the
// order is still in a status from which `next` is reachable — so a stale admin
// view can't force an illegal move. Returns the updated order, or null if the
// order is missing or no longer in a state that permits the transition.
export async function updateOrderStatus(
  id: string,
  next: string,
  opts?: { trackingUrl?: string | null }
): Promise<Order | null> {
  // The current statuses from which `next` is a legal step — the inverse of the
  // lifecycle's forward transitions.
  const from = ORDER_STATUSES.filter((s) => canTransition(s, next));
  if (from.length === 0) return null;
  const rows = await getDb()
    .update(orders)
    // When a tracking link is supplied (e.g. on the shipped transition) it lands
    // in the same guarded write, so status and tracking change atomically.
    .set(
      opts && "trackingUrl" in opts
        ? { status: next, trackingUrl: opts.trackingUrl }
        : { status: next }
    )
    .where(and(eq(orders.id, id), inArray(orders.status, from as string[])))
    .returning();
  return rows[0] ?? null;
}

// Set or clear an order's tracking link without changing its status. Guarded to
// orders that have shipped (or been delivered), so a link can't be attached to
// an order that hasn't gone out yet. Returns the updated order, or null if the
// order is missing or not in a shipped/delivered state.
export async function setOrderTracking(
  id: string,
  trackingUrl: string | null
): Promise<Order | null> {
  const rows = await getDb()
    .update(orders)
    .set({ trackingUrl })
    .where(
      and(eq(orders.id, id), inArray(orders.status, ["shipped", "delivered"]))
    )
    .returning();
  return rows[0] ?? null;
}

// Record a Stripe refund against an order. Stamps the refund id and the time we
// recorded it; guarded to orders not already refunded so a retry can't overwrite
// an earlier refund's bookkeeping. Status is left untouched — the caller marks
// the order cancelled separately (see cancelOrder in the admin router). Returns
// the updated order, or null if the order is missing or already has a refund.
export async function recordRefund(
  id: string,
  refundId: string
): Promise<Order | null> {
  const rows = await getDb()
    .update(orders)
    .set({ stripeRefundId: refundId, refundedAt: new Date() })
    .where(and(eq(orders.id, id), isNull(orders.refundedAt)))
    .returning();
  return rows[0] ?? null;
}
