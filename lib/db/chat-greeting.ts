import { createHash } from "node:crypto";
import { eq } from "drizzle-orm";
import { routing, type Locale } from "@/i18n/routing";
import {
  resolveChatGreeting,
  shouldGreet,
  type ChatGreetingOverrides,
} from "@/lib/orders/chat-greeting";
import { getDb } from "./index";
import { getMessagesForOrder } from "./messages";
import {
  orderMessages,
  siteSettings,
  type Order,
  type OrderMessage,
} from "./schema";

const SETTING_KEY = "chat_greeting";

export async function getChatGreetingOverrides(): Promise<ChatGreetingOverrides> {
  const rows = await getDb()
    .select()
    .from(siteSettings)
    .where(eq(siteSettings.key, SETTING_KEY));
  return (rows[0]?.value as ChatGreetingOverrides | undefined) ?? {};
}

export async function saveChatGreetingOverrides(
  value: ChatGreetingOverrides
): Promise<void> {
  const updatedAt = new Date();
  await getDb()
    .insert(siteSettings)
    .values({ key: SETTING_KEY, value, updatedAt })
    .onConflictDoUpdate({
      target: siteSettings.key,
      set: { value, updatedAt },
    });
}

// The greeting's message id, derived from the order id. A conversation can only
// ever hold one row with it, so the primary key itself prevents duplicates, even
// when two tabs open the order at the same moment.
export function chatGreetingMessageId(orderId: string): string {
  const hex = createHash("sha256")
    .update(`chat-greeting:${orderId}`)
    .digest("hex");
  // Stamp the version (8, custom) and variant bits so it's a well-formed UUID.
  return [
    hex.slice(0, 8),
    hex.slice(8, 12),
    `8${hex.slice(13, 16)}`,
    `a${hex.slice(17, 20)}`,
    hex.slice(20, 32),
  ].join("-");
}

// Load an order's conversation for the customer's page, sending the greeting
// first if it hasn't been sent yet. The greeting is best-effort: if it can't be
// sent, the conversation still loads.
export async function openConversation(
  order: Pick<Order, "id" | "status" | "designMode" | "createdAt">,
  locale: string
): Promise<OrderMessage[]> {
  const messages = await getMessagesForOrder(order.id);
  const id = chatGreetingMessageId(order.id);
  if (!shouldGreet(order) || messages.some((m) => m.id === id)) {
    return messages;
  }

  try {
    const body = await greetingFor(locale);
    await getDb()
      .insert(orderMessages)
      .values({
        id,
        orderId: order.id,
        sender: "studio",
        body,
        // Dated to the order itself so it sorts first even if the studio wrote
        // before the customer's first visit.
        createdAt: order.createdAt,
      })
      .onConflictDoNothing({ target: orderMessages.id });
    return await getMessagesForOrder(order.id);
  } catch (err) {
    console.error(`[chat-greeting] Could not greet order ${order.id}:`, err);
    return messages;
  }
}

async function greetingFor(locale: string): Promise<string> {
  let overrides: ChatGreetingOverrides = {};
  try {
    overrides = await getChatGreetingOverrides();
  } catch (err) {
    // E.g. the site_settings migration hasn't been applied yet.
    console.error("[chat-greeting] Could not load the edited text:", err);
  }
  const known =
    routing.locales.find((l) => l === locale) ?? routing.defaultLocale;
  return resolveChatGreeting(overrides)[known satisfies Locale];
}
