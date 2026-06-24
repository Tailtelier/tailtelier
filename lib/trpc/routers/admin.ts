import { z } from "zod";
import { TRPCError } from "@trpc/server";
import {
  getOrderById,
  listOrders,
  updateOrderStatus,
} from "@/lib/db/orders";
import { createMessage, getMessagesForOrder } from "@/lib/db/messages";
import {
  ORDER_STATUSES,
  canMessage,
  canTransition,
} from "@/lib/orders/status";
import { router, adminProcedure } from "../init";

const orderIdInput = z.object({ id: z.string().min(1) });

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
    createdAt: o.createdAt.toISOString(),
  };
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
      messages: messages.map((m) => ({
        id: m.id,
        sender: m.sender,
        body: m.body,
      })),
    };
  }),

  // Apply a status change. The requested move must be legal from the order's
  // current status; the DB update is guarded too, so a stale view can't force an
  // illegal transition.
  updateStatus: adminProcedure
    .input(orderIdInput.extend({ status: z.enum(ORDER_STATUSES) }))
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
      const updated = await updateOrderStatus(input.id, input.status);
      if (!updated) {
        // The order changed status between our read and the guarded write.
        throw new TRPCError({
          code: "CONFLICT",
          message: "Order status changed — refresh and try again.",
        });
      }
      return { status: updated.status };
    }),

  // Reply to the customer as the studio. Allowed while the conversation is open
  // (i.e. the order isn't delivered or cancelled).
  sendMessage: adminProcedure
    .input(
      orderIdInput.extend({
        body: z
          .string()
          .transform((s) => s.trim())
          .pipe(z.string().min(1, "Message cannot be empty.")),
      })
    )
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
      });
      return {
        message: { id: message.id, sender: message.sender, body: message.body },
      };
    }),
});
