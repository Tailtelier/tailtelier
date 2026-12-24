import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { confirmOrder, getOrderById } from "@tailtelier/shared/db/orders";
import {
  createMessage,
  getMessagesForOrder,
  toMessageDto,
} from "@tailtelier/shared/db/messages";
import { canMessage } from "@tailtelier/shared/orders/status";
import { customerConfirmsDesign } from "@tailtelier/shared/orders/design-mode";
import { sendMessageInput } from "@tailtelier/shared/orders/message-input";
import { router, publicProcedure } from "../init";

const orderIdInput = z.object({ id: z.string().min(1) });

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

  // Post a new customer message — text, an attached photo, or both. The thread
  // stays open through the order's lifecycle and only closes once the order is
  // delivered or cancelled.
  sendMessage: publicProcedure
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
        sender: "customer",
        body: input.body,
        photoUrl: input.photoUrl,
        photo: input.photo,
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
    // The guard didn't match: the order is missing, it wasn't pending, or the
    // customer skipped design confirmation (the studio confirms those).
    const order = await getOrderById(input.id);
    if (!order) {
      throw new TRPCError({ code: "NOT_FOUND", message: "Order not found." });
    }
    if (order.status === "pending" && !customerConfirmsDesign(order.designMode)) {
      throw new TRPCError({
        code: "FORBIDDEN",
        message:
          "This order skipped design confirmation — our studio will review it before production.",
      });
    }
    return { status: order.status };
  }),
});
