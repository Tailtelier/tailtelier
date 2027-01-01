// The storefront's languages. Shared because the admin portal edits
// per-language customer copy (the chat greeting) without depending on next-intl.
export const LOCALES = ["en", "es", "zh-TW"] as const;

export type Locale = (typeof LOCALES)[number];

export const DEFAULT_LOCALE: Locale = "en";
