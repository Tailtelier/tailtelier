import { z } from "zod";
import { routing, type Locale } from "@/i18n/routing";
import en from "@/messages/en.json";
import es from "@/messages/es.json";
import zhTW from "@/messages/zh-TW.json";

// The automatic first message in an order's conversation. It greets the
// customer and steers their ideas toward what the studio can make (tag shape,
// small emojis front or back, handwritten text) while noting that the pet's
// portrait itself can't be changed — fewer requests to turn down, clearer
// briefs.
//
// The text is studio-editable per locale from the admin portal (stored in the
// `site_settings` table under `greetingSettingKey(locale)`); when no custom
// text is saved, the built-in default from messages/<locale>.json is used.

// Keep the greeting short enough to read on one phone screen without scrolling.
export const GREETING_MAX_LENGTH = 340;
export const GREETING_MAX_LINES = 12;

const DEFAULTS: Record<Locale, string> = {
  en: en.orderConversation.greeting,
  es: es.orderConversation.greeting,
  "zh-TW": zhTW.orderConversation.greeting,
};

export function isLocale(value: string): value is Locale {
  return (routing.locales as readonly string[]).includes(value);
}

/** The settings key a locale's custom greeting is stored under. */
export function greetingSettingKey(locale: Locale): string {
  return `chatGreeting.${locale}`;
}

/** The built-in greeting for a locale (unknown locales fall back to English). */
export function defaultGreeting(locale: string): string {
  return isLocale(locale) ? DEFAULTS[locale] : DEFAULTS[routing.defaultLocale];
}

/** The greeting to post: the studio's custom text if set, else the default. */
export function resolveGreeting(
  locale: string,
  custom: string | null | undefined
): string {
  const trimmed = custom?.trim();
  return trimmed ? trimmed : defaultGreeting(locale);
}

// Normalize newlines so line counting (and storage) is consistent across
// browsers that submit CRLF from a textarea.
function normalize(text: string): string {
  return text.replace(/\r\n?/g, "\n").trim();
}

// The admin input for saving a locale's greeting. An empty value resets the
// locale to the built-in default.
export const greetingInput = z.object({
  locale: z.enum(routing.locales),
  text: z
    .string()
    .transform(normalize)
    .refine((t) => t.length <= GREETING_MAX_LENGTH, {
      message: `Keep the greeting under ${GREETING_MAX_LENGTH} characters so it fits on one phone screen.`,
    })
    .refine((t) => t.split("\n").length <= GREETING_MAX_LINES, {
      message: `Keep the greeting to ${GREETING_MAX_LINES} lines or fewer so it fits on one phone screen.`,
    }),
});

// Whether opening the order page should post the greeting: only into an open
// conversation, only once per order, and only before the customer has written
// anything (an order whose customer already started the thread doesn't need
// guidance pushed above their own messages).
export function shouldGreet(input: {
  canMessage: boolean;
  greetingSentAt: Date | null;
  hasCustomerMessage: boolean;
}): boolean {
  return (
    input.canMessage && input.greetingSentAt == null && !input.hasCustomerMessage
  );
}
