import { asc, eq } from "drizzle-orm";
import { getDb } from "./index";
import {
  orderMessages,
  type MessageSender,
  type OrderMessage,
} from "./schema";

// All messages for an order's confirmation conversation, oldest first so the
// client can render them top-to-bottom.
export async function getMessagesForOrder(
  orderId: string
): Promise<OrderMessage[]> {
  return getDb()
    .select()
    .from(orderMessages)
    .where(eq(orderMessages.orderId, orderId))
    .orderBy(asc(orderMessages.createdAt));
}

// Append a message to an order's conversation. Callers are responsible for
// enforcing the order's status (the conversation is closed once confirmed).
export async function createMessage(input: {
  orderId: string;
  sender: MessageSender;
  body: string;
}): Promise<OrderMessage> {
  const rows = await getDb()
    .insert(orderMessages)
    .values(input)
    .returning();
  return rows[0];
}
