import type { MetadataRoute } from "next";
import { absoluteUrl } from "@/lib/seo";
import { products } from "@/lib/products";
import { routing } from "@/i18n/routing";
import { alternatesFor } from "@/lib/i18n/alternates";

// Generates /sitemap.xml listing every publicly indexable route, once per
// locale, with hreflang alternates linking the language variants together.
// Private flows (cart, checkout, orders, admin) are intentionally excluded —
// they're also disallowed in robots.ts.
//
// With `localePrefix: "as-needed"`, the default locale (en) is unprefixed and
// other locales carry a `/<locale>` prefix.
const ROUTES: { path: string; changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"]; priority: number }[] = [
  { path: "/", changeFrequency: "weekly", priority: 1 },
  { path: "/shop", changeFrequency: "weekly", priority: 0.9 },
  { path: "/privacy", changeFrequency: "yearly", priority: 0.3 },
  { path: "/terms", changeFrequency: "yearly", priority: 0.3 },
  ...products.map((product) => ({
    path: `/shop/${product.slug}`,
    changeFrequency: "monthly" as const,
    priority: 0.8,
  })),
];

export default function sitemap(): MetadataRoute.Sitemap {
  return ROUTES.flatMap(({ path, changeFrequency, priority }) => {
    const { languages } = alternatesFor(path);
    return routing.locales.map((locale) => ({
      url: absoluteUrl(languages[locale]),
      changeFrequency,
      priority,
      alternates: {
        languages: Object.fromEntries(
          routing.locales.map((l) => [l, absoluteUrl(languages[l])])
        ),
      },
    }));
  });
}
