import { and, eq, isNull } from "drizzle-orm";
import { getDb } from "./index";
import { orderMessages, orders, type Order, type OrderMessage } from "./schema";
import { getSetting } from "./settings";
import { canMessage } from "@/lib/orders/status";
import {
  greetingSettingKey,
  isLocale,
  resolveGreeting,
  shouldGreet,
} from "@/lib/orders/greeting";

// Post the automatic greeting into an order's conversation the first time the
// customer opens it (see lib/orders/greeting.ts for the content rules).
//
// Exactly-once: the order's `greetingSentAt` is claimed with a conditional
// UPDATE (… WHERE greeting_sent_at IS NULL) before the message is inserted, so
// concurrent page loads — a double refresh, two tabs — can't both post it. The
// message is stamped with the order's creation time so it always sorts first in
// the thread, even if the studio already replied before the customer visited.
//
// Best-effort: any failure is logged and swallowed so the order page still
// renders (the claim is released if the insert fails, so the next visit can
// retry). Returns the posted message, or null when nothing was posted.
export async function postGreetingOnce(
  order: Pick<Order, "id" | "status" | "greetingSentAt" | "createdAt">,
  messages: Pick<OrderMessage, "sender">[],
  locale: string
): Promise<OrderMessage | null> {
  if (
    !shouldGreet({
      canMessage: canMessage(order.status),
      greetingSentAt: order.greetingSentAt,
      hasCustomerMessage: messages.some((m) => m.sender === "customer"),
    })
  ) {
    return null;
  }

  const db = getDb();
  try {
    const claimed = await db
      .update(orders)
      .set({ greetingSentAt: new Date() })
      .where(and(eq(orders.id, order.id), isNull(orders.greetingSentAt)))
      .returning({ id: orders.id });
    if (claimed.length === 0) return null; // Another request got there first.

    try {
      const custom = isLocale(locale)
        ? await getSetting(greetingSettingKey(locale))
        : null;
      const rows = await db
        .insert(orderMessages)
        .values({
          orderId: order.id,
          sender: "studio",
          body: resolveGreeting(locale, custom),
          createdAt: order.createdAt,
        })
        .returning();
      return rows[0] ?? null;
    } catch (err) {
      // Release the claim so a later visit can retry the greeting.
      await db
        .update(orders)
        .set({ greetingSentAt: null })
        .where(eq(orders.id, order.id))
        .catch(() => {});
      throw err;
    }
  } catch (err) {
    console.error("[greeting] Could not post the chat greeting:", err);
    return null;
  }
}
