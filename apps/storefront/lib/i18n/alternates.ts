import { routing, type Locale } from "@/i18n/routing";

// Build the `alternates` block for a storefront page's metadata: the canonical
// (always the unprefixed default-locale URL) plus one hreflang entry per locale
// and an `x-default` pointing at the default locale. `path` is the locale-less
// pathname, e.g. "/" or "/shop".
//
// With `localePrefix: "as-needed"`, the default locale (en) is unprefixed while
// other locales carry a `/<locale>` prefix.
export function alternatesFor(path: string) {
  const clean = path === "/" ? "" : path;

  const languages: Record<string, string> = {};
  for (const locale of routing.locales) {
    languages[locale] = localePath(locale, clean);
  }
  languages["x-default"] = clean || "/";

  return {
    canonical: clean || "/",
    languages,
  };
}

function localePath(locale: Locale, cleanPath: string): string {
  if (locale === routing.defaultLocale) {
    return cleanPath || "/";
  }
  return `/${locale}${cleanPath}`;
}

// Map an app locale to its Open Graph `locale` value (BCP-47 → underscore form).
const OG_LOCALES: Record<Locale, string> = {
  en: "en_US",
  es: "es_ES",
  "zh-TW": "zh_TW",
};

export function ogLocale(locale: Locale): string {
  return OG_LOCALES[locale];
}

export function ogAlternateLocales(active: Locale): string[] {
  return routing.locales
    .filter((l) => l !== active)
    .map((l) => OG_LOCALES[l]);
}
