import { asc, eq } from "drizzle-orm";
import { getDb } from "./index";
import {
  orderMessages,
  type MessageSender,
  type OrderMessage,
} from "./schema";
import { safeHttpUrl } from "@/lib/safe-url";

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
// enforcing the order's status (the conversation is closed once confirmed) and
// for ensuring the message carries a body, a photo, or both.
export async function createMessage(input: {
  orderId: string;
  sender: MessageSender;
  body: string;
  photoUrl?: string;
  photo?: string;
}): Promise<OrderMessage> {
  const rows = await getDb()
    .insert(orderMessages)
    .values(input)
    .returning();
  return rows[0];
}

// Shape a stored message row into the conversation DTO the customer and admin
// clients render. Defined here (next to the row type) so every reader — both
// tRPC routers and the order page's server-side initial load — agrees on the
// wire shape: exactly what the UI needs, with nullable photo columns narrowed to
// `undefined` so the optional client fields line up.
//
// `photoUrl` is passed through `safeHttpUrl`: it's validated to https at the
// send edge (sendMessageInput), but rows persisted before that rule — or via
// any other path — are defended here too, so a non-http(s) scheme can never
// reach the bubble's `href`/`src`. Mirrors the order-item photo guard on the
// order page (see lib/safe-url.ts).
export function toMessageDto(m: OrderMessage) {
  return {
    id: m.id,
    sender: m.sender,
    body: m.body,
    photoUrl: safeHttpUrl(m.photoUrl) ?? undefined,
    photo: m.photo ?? undefined,
  };
}
