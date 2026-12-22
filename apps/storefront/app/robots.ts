import type { MetadataRoute } from "next";
import { absoluteUrl } from "@/lib/seo";
import { routing } from "@/i18n/routing";

// Generates /robots.txt. Crawlers may index the marketing and shop pages but
// are kept out of API routes and customer-private flows (checkout, individual
// orders) which carry no SEO value and shouldn't surface in search results.
// (The cart is a header drawer, not a route.) The private flows are disallowed
// for every locale prefix; api stays unprefixed (outside i18n routing).
const PRIVATE_FLOWS = ["/checkout", "/orders"];

export default function robots(): MetadataRoute.Robots {
  const localizedPrivate = routing.locales.flatMap((locale) =>
    PRIVATE_FLOWS.map((path) =>
      locale === routing.defaultLocale ? path : `/${locale}${path}`
    )
  );

  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/api", ...localizedPrivate],
    },
    sitemap: absoluteUrl("/sitemap.xml"),
    host: absoluteUrl("/"),
  };
}
