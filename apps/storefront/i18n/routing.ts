import { defineRouting } from "next-intl/routing";
import { DEFAULT_LOCALE, LOCALES } from "@tailtelier/shared/locales";

// Single source of truth for the storefront's URL strategy; the locales
// themselves live in @tailtelier/shared/locales.
// `localePrefix: "as-needed"` keeps the default locale (en) unprefixed
// (`/shop`) while other locales are path-prefixed (`/es/shop`, `/zh-TW/shop`).
//
// Admin (`/admin/*`) and API (`/api/*`) are intentionally NOT routed through
// next-intl — they stay locale-agnostic (see middleware.ts).
export const routing = defineRouting({
  locales: LOCALES,
  defaultLocale: DEFAULT_LOCALE,
  localePrefix: "as-needed",
});

export type Locale = (typeof routing.locales)[number];
