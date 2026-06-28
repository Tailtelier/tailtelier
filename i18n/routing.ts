import { defineRouting } from "next-intl/routing";

// Single source of truth for the storefront's locales and URL strategy.
// `localePrefix: "as-needed"` keeps the default locale (en) unprefixed
// (`/shop`) while other locales are path-prefixed (`/es/shop`, `/zh-TW/shop`).
//
// Admin (`/admin/*`) and API (`/api/*`) are intentionally NOT routed through
// next-intl — they stay locale-agnostic (see middleware.ts).
export const routing = defineRouting({
  locales: ["en", "es", "zh-TW"],
  defaultLocale: "en",
  localePrefix: "as-needed",
});

export type Locale = (typeof routing.locales)[number];
