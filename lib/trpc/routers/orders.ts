import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { confirmOrder, getOrderById } from "@/lib/db/orders";
import { createMessage, getMessagesForOrder } from "@/lib/db/messages";
import type { MessageSender } from "@/lib/db/schema";
import { canMessage } from "@/lib/orders/status";
import { router, publicProcedure } from "../init";

const orderIdInput = z.object({ id: z.string().min(1) });

// Map a stored message row to the conversation DTO the client renders. Shaping
// it here (rather than returning the raw row) keeps the wire payload to exactly
// what the UI needs and avoids leaking Date-typed columns across a link with no
// serializer.
function toMessageDto(m: { id: string; sender: MessageSender; body: string }) {
  return { id: m.id, sender: m.sender, body: m.body };
}

export const ordersRouter = router({
  // The order's status alongside its messages. This is what the order page
  // polls to keep the conversation (and the read-only state) live.
  messages: publicProcedure.input(orderIdInput).query(async ({ input }) => {
    const order = await getOrderById(input.id);
    if (!order) {
      throw new TRPCError({ code: "NOT_FOUND", message: "Order not found." });
    }
    const messages = await getMessagesForOrder(input.id);
    return { status: order.status, messages: messages.map(toMessageDto) };
  }),

  // Post a new customer message. The thread stays open through the order's
  // lifecycle and only closes once the order is delivered or cancelled.
  sendMessage: publicProcedure
    .input(
      orderIdInput.extend({
        // Trim first, then require non-empty so whitespace-only is rejected.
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
        sender: "customer",
        body: input.body,
      });
      return { message: toMessageDto(message) };
    }),

  // Confirm a pending order, moving it to "confirmed" (which closes the
  // conversation). Idempotent: returns the resulting status, or the current
  // status if the order is no longer pending — matching the client, which
  // treats "already not pending" the same as a successful confirm.
  confirm: publicProcedure.input(orderIdInput).mutation(async ({ input }) => {
    const confirmed = await confirmOrder(input.id);
    if (confirmed) {
      return { status: confirmed.status };
    }
    // The guard didn't match: either the order is missing or it wasn't pending.
    const order = await getOrderById(input.id);
    if (!order) {
      throw new TRPCError({ code: "NOT_FOUND", message: "Order not found." });
    }
    return { status: order.status };
  }),
});
