import { z } from "zod";
import { TRPCError } from "@trpc/server";
import {
  getOrderById,
  listOrders,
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
import { env } from "@/lib/env";
import { sendEmail, isEmailConfigured } from "@/lib/email";
import { OrderConfirmationEmail } from "@/lib/emails/order-confirmation";
import { OrderShippedEmail } from "@/lib/emails/order-shipped";
import { OrderInProductionEmail } from "@/lib/emails/order-in-production";
import { OrderCancelledEmail } from "@/lib/emails/order-cancelled";
import { router, adminProcedure } from "../init";

const orderIdInput = z.object({ id: z.string().min(1) });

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
    email: o.email,
    status: o.status,
    amountTotal: o.amountTotal,
    currency: o.currency,
    items: o.items,
    shipping: o.shipping,
    trackingUrl: o.trackingUrl,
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
      orderRef: order.id,
      customerName: order.shipping?.name ?? null,
      customerEmail: order.email,
      placedAt: order.createdAt,
      orderUrl: base ? `${base}/orders/${order.id}` : null,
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
  id: string;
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
      orderRef: order.id,
      customerName: order.shipping?.name ?? null,
      orderUrl: base ? `${base}/orders/${order.id}` : null,
      trackingUrl: order.trackingUrl,
      logoUrl: base ? `${base}/logo.png` : null,
    }),
  });
}

// Notify the customer that their order is now in production. Best-effort, like
// the shipped notification: non-throwing and a no-op when email isn't
// configured, so it never breaks the status update that triggered it.
async function sendInProductionEmail(order: {
  id: string;
  email: string | null;
  shipping: { name?: string | null } | null;
}) {
  if (!order.email) return;
  const base = env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "");
  await sendEmail({
    to: order.email,
    subject: "We're crafting your Tailtelier piece ✦",
    react: OrderInProductionEmail({
      orderRef: order.id,
      customerName: order.shipping?.name ?? null,
      orderUrl: base ? `${base}/orders/${order.id}` : null,
      logoUrl: base ? `${base}/logo.png` : null,
    }),
  });
}

// Notify the customer that their order has been cancelled. Best-effort, like
// the shipped notification: non-throwing and a no-op when email isn't
// configured, so it never breaks the status update that triggered it.
async function sendCancelledEmail(order: {
  id: string;
  email: string | null;
  shipping: { name?: string | null } | null;
}) {
  if (!order.email) return;
  const base = env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "");
  await sendEmail({
    to: order.email,
    subject: "Your Tailtelier order has been cancelled",
    react: OrderCancelledEmail({
      orderRef: order.id,
      customerName: order.shipping?.name ?? null,
      orderUrl: base ? `${base}/orders/${order.id}` : null,
      logoUrl: base ? `${base}/logo.png` : null,
    }),
  });
}

// Studio-only order management. Every procedure here runs behind
// `adminProcedure`, which verifies the signed admin session cookie.
export const adminRouter = router({
  // Orders for the dashboard list, newest first, optionally filtered by status.
  listOrders: adminProcedure
    .input(
      z.object({ status: z.enum(ORDER_STATUSES).optional() }).optional()
    )
    .query(async ({ input }) => {
      const rows = await listOrders(input?.status);
      return { orders: rows.map(toAdminOrderDto) };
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
      if (input.status === "shipped") await sendShippedEmail(updated);
      else if (input.status === "in_production")
        await sendInProductionEmail(updated);
      else if (input.status === "cancelled") await sendCancelledEmail(updated);
      return { status: updated.status, trackingUrl: updated.trackingUrl };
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
});
