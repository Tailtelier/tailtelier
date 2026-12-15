import Stripe from "stripe";
import { z } from "zod";
import { TRPCError } from "@trpc/server";
import {
  getOrderById,
  listOrders,
  recordRefund,
  setOrderTracking,
  updateOrderStatus,
} from "@/lib/db/orders";
import type { Order } from "@/lib/db/schema";
import {
  createMessage,
  getMessagesForOrder,
  toMessageDto,
} from "@/lib/db/messages";
import {
  ORDER_STATUSES,
  canMessage,
  canTransition,
} from "@/lib/orders/status";
import { sendMessageInput } from "@/lib/orders/message-input";
import { toDesignMode } from "@/lib/orders/design-mode";
import { env } from "@/lib/env";
import { sendEmail, isEmailConfigured } from "@/lib/email";
import { OrderConfirmationEmail } from "@/lib/emails/order-confirmation";
import { OrderShippedEmail } from "@/lib/emails/order-shipped";
import { OrderInProductionEmail } from "@/lib/emails/order-in-production";
import { OrderCancelledEmail } from "@/lib/emails/order-cancelled";
import { getSettings, setSetting } from "@/lib/db/settings";
import {
  GREETING_MAX_LENGTH,
  GREETING_MAX_LINES,
  defaultGreeting,
  greetingInput,
  greetingSettingKey,
} from "@/lib/orders/greeting";
import { routing } from "@/i18n/routing";
import { router, adminProcedure } from "../init";

const orderIdInput = z.object({ id: z.string().min(1) });

// Default page size for the admin order list when the client doesn't specify
// one. Kept here so the server has a sensible bound even for an input-less call.
const DEFAULT_PAGE_SIZE = 20;

// A carrier tracking link. Restricted to http(s) so the value — which is
// rendered as an href on the customer's order page — can't carry a javascript:
// or other non-web scheme. Exported for unit testing, mirroring the
// `checkoutItemSchema` pattern in checkout.ts.
export const trackingUrlSchema = z.url({
  protocol: /^https?$/,
  error: "Enter a valid http(s) tracking URL",
});

// Shape an order for the admin list/detail views. Returned verbatim from the DB
// row minus nothing sensitive — the admin sees everything — but stamped through
// a plain object so Date columns serialize predictably over the link.
function toAdminOrderDto(o: Awaited<ReturnType<typeof getOrderById>>) {
  if (!o) return null;
  return {
    id: o.id,
    // The short, customer-facing reference shown in the dashboard and used in
    // the customer's emails/links.
    orderNumber: o.orderNumber,
    email: o.email,
    status: o.status,
    amountTotal: o.amountTotal,
    currency: o.currency,
    items: o.items,
    shipping: o.shipping,
    // The customer's order-level design-confirmation choice ("preview" or
    // "skip"). Informational for the studio: staff approval is required to
    // move any order forward regardless of the choice.
    designMode: toDesignMode(o.designMode),
    trackingUrl: o.trackingUrl,
    // Whether a refund can be issued on cancellation: there's a Stripe payment
    // intent to refund against. Exposed so the admin UI can show/enable the
    // refund option without leaking the payment intent id itself.
    refundable: !!o.stripePaymentIntentId,
    // When a refund was issued (ISO), or null. Lets the detail page show whether
    // a cancelled order was refunded.
    refundedAt: o.refundedAt?.toISOString() ?? null,
    createdAt: o.createdAt.toISOString(),
  };
}

// Re-send the order confirmation/receipt to the customer, rebuilt from the
// persisted order. Mirrors the email sent on checkout.session.completed (see
// lib/db/orders.ts) so a resend from the dashboard matches what the customer
// originally received. Returns sendEmail's result (true when handed to Resend).
async function sendConfirmationEmail(order: Order): Promise<boolean> {
  if (!order.email) return false;
  const base = env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "");
  return sendEmail({
    to: order.email,
    subject: "Your Tailtelier order is confirmed ✦",
    react: OrderConfirmationEmail({
      orderRef: order.orderNumber,
      customerName: order.shipping?.name ?? null,
      customerEmail: order.email,
      placedAt: order.createdAt,
      orderUrl: base ? `${base}/orders/${order.orderNumber}` : null,
      items: order.items,
      amountTotal: order.amountTotal,
      currency: order.currency,
      shipping: order.shipping,
      logoUrl: base ? `${base}/logo.png` : null,
    }),
  });
}

// Notify the customer that their order has shipped. Best-effort: sendEmail is
// non-throwing and no-ops when email isn't configured, so this never breaks the
// status update that triggered it.
async function sendShippedEmail(order: {
  orderNumber: string;
  email: string | null;
  trackingUrl: string | null;
  shipping: { name?: string | null } | null;
}) {
  if (!order.email) return;
  const base = env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "");
  await sendEmail({
    to: order.email,
    subject: "Your Tailtelier order has shipped ✦",
    react: OrderShippedEmail({
      orderRef: order.orderNumber,
      customerName: order.shipping?.name ?? null,
      orderUrl: base ? `${base}/orders/${order.orderNumber}` : null,
      trackingUrl: order.trackingUrl,
      logoUrl: base ? `${base}/logo.png` : null,
    }),
  });
}

// Notify the customer that their order is now in production. Best-effort, like
// the shipped notification: non-throwing and a no-op when email isn't
// configured, so it never breaks the status update that triggered it.
async function sendInProductionEmail(order: {
  orderNumber: string;
  email: string | null;
  shipping: { name?: string | null } | null;
}) {
  if (!order.email) return;
  const base = env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "");
  await sendEmail({
    to: order.email,
    subject: "We're crafting your Tailtelier piece ✦",
    react: OrderInProductionEmail({
      orderRef: order.orderNumber,
      customerName: order.shipping?.name ?? null,
      orderUrl: base ? `${base}/orders/${order.orderNumber}` : null,
      logoUrl: base ? `${base}/logo.png` : null,
    }),
  });
}

// Notify the customer that their order has been cancelled, optionally confirming
// the refund. Best-effort like the other sends: non-throwing and a no-op when
// email isn't configured, so it never breaks the cancellation that triggered it.
async function sendCancelledEmail(
  order: Order,
  opts: { refunded: boolean }
) {
  if (!order.email) return;
  const base = env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "");
  await sendEmail({
    to: order.email,
    subject: "Your Tailtelier order has been cancelled",
    react: OrderCancelledEmail({
      orderRef: order.orderNumber,
      customerName: order.shipping?.name ?? null,
      orderUrl: base ? `${base}/orders/${order.orderNumber}` : null,
      refunded: opts.refunded,
      amountTotal: order.amountTotal,
      currency: order.currency,
      logoUrl: base ? `${base}/logo.png` : null,
    }),
  });
}

// Studio-only order management. Every procedure here runs behind
// `adminProcedure`, which verifies the signed admin session cookie.
export const adminRouter = router({
  // A page of orders for the dashboard list, newest first, optionally filtered
  // by status and/or a free-text search term. Paginated server-side so the list
  // loads a bounded number of rows however many orders exist; returns the total
  // match count alongside the page so the UI can render pagination controls.
  listOrders: adminProcedure
    .input(
      z
        .object({
          status: z.enum(ORDER_STATUSES).optional(),
          // Trimmed search term; empty after trimming is treated as no search.
          search: z.string().trim().max(200).optional(),
          // Zero-based page index and page size, both bounded so a crafted input
          // can't request an unbounded result set.
          page: z.number().int().min(0).optional(),
          pageSize: z.number().int().min(1).max(100).optional(),
        })
        .optional()
    )
    .query(async ({ input }) => {
      const page = input?.page ?? 0;
      const pageSize = input?.pageSize ?? DEFAULT_PAGE_SIZE;
      const search = input?.search || undefined;
      const { orders, total } = await listOrders({
        status: input?.status,
        search,
        limit: pageSize,
        offset: page * pageSize,
      });
      return {
        orders: orders.map(toAdminOrderDto),
        total,
        page,
        pageSize,
        // Total number of pages for the current filters, at least 1 so the UI
        // always has a sensible upper bound even when there are no results.
        pageCount: Math.max(1, Math.ceil(total / pageSize)),
      };
    }),

  // A single order with its full conversation, for the detail page.
  getOrder: adminProcedure.input(orderIdInput).query(async ({ input }) => {
    const order = await getOrderById(input.id);
    if (!order) {
      throw new TRPCError({ code: "NOT_FOUND", message: "Order not found." });
    }
    const messages = await getMessagesForOrder(input.id);
    return {
      order: toAdminOrderDto(order),
      messages: messages.map(toMessageDto),
    };
  }),

  // Apply a status change. The requested move must be legal from the order's
  // current status; the DB update is guarded too, so a stale view can't force an
  // illegal transition.
  updateStatus: adminProcedure
    .input(
      orderIdInput.extend({
        status: z.enum(ORDER_STATUSES),
        // Optional tracking link, only meaningful on the shipped transition.
        trackingUrl: trackingUrlSchema.optional(),
      })
    )
    .mutation(async ({ input }) => {
      const order = await getOrderById(input.id);
      if (!order) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Order not found." });
      }
      if (!canTransition(order.status, input.status)) {
        throw new TRPCError({
          code: "CONFLICT",
          message: `Cannot move an order from "${order.status}" to "${input.status}".`,
        });
      }
      const shipping = input.status === "shipped";
      const updated = await updateOrderStatus(
        input.id,
        input.status,
        // Carry the tracking link through the same write when shipping.
        shipping ? { trackingUrl: input.trackingUrl ?? null } : undefined
      );
      if (!updated) {
        // The order changed status between our read and the guarded write.
        throw new TRPCError({
          code: "CONFLICT",
          message: "Order status changed — refresh and try again.",
        });
      }
      // Fire the per-transition customer notification. Each is best-effort and
      // never throws, so a failed send can't roll back the status change.
      // Cancellation is intentionally not handled here — it flows through the
      // dedicated `cancelOrder` mutation, which also issues the refund.
      if (input.status === "shipped") await sendShippedEmail(updated);
      else if (input.status === "in_production")
        await sendInProductionEmail(updated);
      return { status: updated.status, trackingUrl: updated.trackingUrl };
    }),

  // Cancel an order, optionally issuing a full Stripe refund. A dedicated,
  // deliberate flow separate from updateStatus: the cancellation is claimed with
  // the same guarded write, then the refund and the cancellation email are both
  // best-effort. A refund failure does NOT roll back the cancellation (the order
  // is already cancelled) — it's reported back so the studio can issue it
  // manually in Stripe.
  cancelOrder: adminProcedure
    .input(orderIdInput.extend({ refund: z.boolean().optional() }))
    .mutation(async ({ input }) => {
      const order = await getOrderById(input.id);
      if (!order) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Order not found." });
      }
      if (!canTransition(order.status, "cancelled")) {
        throw new TRPCError({
          code: "CONFLICT",
          message: `Cannot cancel an order that is "${order.status}".`,
        });
      }
      // Claim the cancellation atomically. The guarded write returns null if the
      // order moved on between our read and this write.
      const updated = await updateOrderStatus(input.id, "cancelled");
      if (!updated) {
        throw new TRPCError({
          code: "CONFLICT",
          message: "Order status changed — refresh and try again.",
        });
      }

      // Best-effort refund. Never throws past here: the order is already
      // cancelled, so we record the outcome and let the UI surface it.
      let refunded = false;
      let refundError: string | undefined;
      if (input.refund) {
        if (!env.STRIPE_SECRET_KEY) {
          refundError =
            "Stripe isn't configured — refund was not issued. Issue it manually.";
        } else if (!order.stripePaymentIntentId) {
          refundError =
            "This order has no payment on file — no refund was issued.";
        } else if (order.refundedAt) {
          // Already refunded by an earlier cancellation attempt.
          refunded = true;
        } else {
          try {
            const stripe = new Stripe(env.STRIPE_SECRET_KEY);
            const refund = await stripe.refunds.create(
              { payment_intent: order.stripePaymentIntentId },
              // Idempotent against double-clicks / webhook-style retries so a
              // single cancellation can't refund the customer twice.
              { idempotencyKey: `cancel-refund-${order.id}` }
            );
            await recordRefund(order.id, refund.id);
            refunded = true;
          } catch (err) {
            refundError =
              err instanceof Stripe.errors.StripeError
                ? `Refund failed: ${err.message} — issue it manually in Stripe.`
                : "Refund failed — issue it manually in Stripe.";
          }
        }
      }

      await sendCancelledEmail(updated, { refunded });

      return { status: updated.status, refunded, refundError };
    }),

  // Set or clear an order's tracking link without changing its status. Used to
  // add or fix a link after the order has already shipped.
  setTracking: adminProcedure
    .input(orderIdInput.extend({ trackingUrl: trackingUrlSchema.nullable() }))
    .mutation(async ({ input }) => {
      const updated = await setOrderTracking(input.id, input.trackingUrl);
      if (!updated) {
        throw new TRPCError({
          code: "CONFLICT",
          message: "Tracking can only be set on a shipped order.",
        });
      }
      return { trackingUrl: updated.trackingUrl };
    }),

  // Re-send the confirmation/receipt email for an order. Useful when the
  // original send failed or the customer lost the email. Unlike the automatic
  // send on checkout, this surfaces failures to the studio rather than
  // swallowing them, so the button can report whether it actually went out.
  resendConfirmation: adminProcedure
    .input(orderIdInput)
    .mutation(async ({ input }) => {
      const order = await getOrderById(input.id);
      if (!order) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Order not found." });
      }
      if (!order.email) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "This order has no email address on file.",
        });
      }
      if (!isEmailConfigured()) {
        throw new TRPCError({
          code: "PRECONDITION_FAILED",
          message:
            "Email isn't configured on the server (set RESEND_API_KEY and EMAIL_FROM).",
        });
      }
      const sent = await sendConfirmationEmail(order);
      if (!sent) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message:
            "The confirmation email could not be sent. Check the server logs.",
        });
      }
      return { sent: true, to: order.email };
    }),

  // Reply to the customer as the studio — text, an attached photo, or both.
  // Allowed while the conversation is open (i.e. the order isn't delivered or
  // cancelled).
  sendMessage: adminProcedure
    .input(sendMessageInput)
    .mutation(async ({ input }) => {
      const order = await getOrderById(input.id);
      if (!order) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Order not found." });
      }
      if (!canMessage(order.status)) {
        throw new TRPCError({
          code: "CONFLICT",
          message: "This conversation is closed.",
        });
      }
      const message = await createMessage({
        orderId: input.id,
        sender: "studio",
        body: input.body,
        photoUrl: input.photoUrl,
        photo: input.photo,
      });
      return { message: toMessageDto(message) };
    }),

  // The automatic chat greeting, per storefront locale: the studio's saved text
  // (empty when none — the built-in default is then used) alongside that
  // default, so the settings page can show what customers currently receive.
  getGreetings: adminProcedure.query(async () => {
    const saved = await getSettings(routing.locales.map(greetingSettingKey));
    return {
      maxLength: GREETING_MAX_LENGTH,
      maxLines: GREETING_MAX_LINES,
      greetings: routing.locales.map((locale) => ({
        locale,
        text: saved[greetingSettingKey(locale)] ?? "",
        defaultText: defaultGreeting(locale),
      })),
    };
  }),

  // Save a locale's greeting. Applies to conversations greeted from now on
  // (already-posted greetings are part of their thread and stay as sent). An
  // empty text resets the locale to the built-in default.
  setGreeting: adminProcedure.input(greetingInput).mutation(async ({ input }) => {
    await setSetting(greetingSettingKey(input.locale), input.text);
    return { locale: input.locale, text: input.text };
  }),
});
