import { z } from "zod";
import { routing, type Locale } from "@/i18n/routing";
import { customerConfirmsDesign } from "@/lib/orders/design-mode";

// The automatic first message in an order's conversation: it lists what we can
// customize and what we can't, so customers send briefs we can say yes to.
//
// The team edits the text at /admin/greeting; these are the defaults used until
// they do. Plain text only: line breaks and emojis are shown as typed.
export const DEFAULT_CHAT_GREETING: Record<Locale, string> = {
  en: `Hi! 🐾 Thank you for your order. Here's what we can customize:

🏷️ Tag shape
✨ Small emojis (front or back)
✍️ Handwritten text

Your pet's portrait stays true to your photo, so we can't change it, for example by adding fur, clothes or accessories.

What do you have in mind?`,
  es: `¡Hola! 🐾 Gracias por tu pedido. Esto es lo que podemos personalizar:

🏷️ Forma de la placa
✨ Emojis pequeños (delante o detrás)
✍️ Texto manuscrito

El retrato de tu mascota será fiel a tu foto, así que no podemos modificarlo, por ejemplo añadiendo pelo, ropa o accesorios.

¿Qué tienes en mente?`,
  "zh-TW": `嗨！🐾 謝謝您的訂購，以下是可以客製的項目：

🏷️ 吊牌形狀
✨ 小表情符號（正面或背面）
✍️ 手寫文字

毛孩的肖像會以照片為準，恕無法另外修改，例如增加毛髮、衣服或配件。

您有什麼想法呢？`,
};

// Keeps an edited greeting short enough to read on one phone screen.
export const CHAT_GREETING_MAX_LENGTH = 400;

const greetingText = z
  .string()
  .trim()
  .max(
    CHAT_GREETING_MAX_LENGTH,
    `Keep each greeting under ${CHAT_GREETING_MAX_LENGTH} characters.`
  );

export const chatGreetingInput = z.object(
  Object.fromEntries(
    routing.locales.map((locale) => [locale, greetingText])
  ) as Record<Locale, typeof greetingText>
);

// What the team has customized. A locale left out uses its default.
export type ChatGreetingOverrides = Partial<Record<Locale, string>>;

// The text for every locale, with the team's edits applied over the defaults.
export function resolveChatGreeting(
  overrides: ChatGreetingOverrides
): Record<Locale, string> {
  const resolved = { ...DEFAULT_CHAT_GREETING };
  for (const locale of routing.locales) {
    const text = overrides[locale]?.trim();
    if (text) resolved[locale] = text;
  }
  return resolved;
}

// Keep only real edits: blank or default text means "use the default", so those
// locales still pick up future changes to the default copy.
export function toChatGreetingOverrides(
  texts: Record<Locale, string>
): ChatGreetingOverrides {
  const overrides: ChatGreetingOverrides = {};
  for (const locale of routing.locales) {
    const text = texts[locale].trim();
    if (text && text !== DEFAULT_CHAT_GREETING[locale]) {
      overrides[locale] = text;
    }
  }
  return overrides;
}

// Only orders still waiting on the customer's design approval are greeted.
// Asking for ideas after they skipped or approved the design would contradict
// the rest of the page.
export function shouldGreet(order: {
  status: string;
  designMode: unknown;
}): boolean {
  return order.status === "pending" && customerConfirmsDesign(order.designMode);
}
