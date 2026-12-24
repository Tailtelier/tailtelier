import { absoluteUrl, OG_IMAGE, SITE_DESCRIPTION, SITE_NAME, SITE_URL } from "@/lib/seo";
import type { Product } from "@/lib/products";
import { FAQS } from "@/lib/faq";

// Builders for schema.org JSON-LD payloads. Each returns a plain object handed
// to <JsonLd>. Keeping them here (server-only, no JSX) lets pages compose the
// exact graph they need without duplicating boilerplate.

// The Organization behind the storefront — powers brand knowledge panels and
// is referenced by other nodes via its @id.
export function organizationSchema(): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": `${SITE_URL}/#organization`,
    name: SITE_NAME,
    url: SITE_URL,
    logo: absoluteUrl("/logo.png"),
    description: SITE_DESCRIPTION,
  };
}

// The website itself, wired with a search action and back to the Organization.
export function websiteSchema(): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${SITE_URL}/#website`,
    name: SITE_NAME,
    url: SITE_URL,
    description: SITE_DESCRIPTION,
    publisher: { "@id": `${SITE_URL}/#organization` },
  };
}

// A single keepsake as a schema.org Product with an Offer. Prices are
// "from" amounts, so we advertise them via lowPrice on an AggregateOffer.
export function productSchema(product: Product): Record<string, unknown> {
  const url = absoluteUrl(`/shop/${product.slug}`);
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    "@id": `${url}#product`,
    name: product.name,
    description: product.tagline,
    url,
    image: absoluteUrl(OG_IMAGE),
    brand: { "@type": "Brand", name: SITE_NAME },
    material: product.metals,
    offers: {
      "@type": "AggregateOffer",
      priceCurrency: "USD",
      lowPrice: product.priceFrom,
      offerCount: product.metals.length,
      availability: "https://schema.org/InStock",
      url,
    },
  };
}

// A breadcrumb trail. `items` is ordered root→current; the current page may
// omit a url.
export function breadcrumbSchema(
  items: { name: string; path?: string }[]
): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: item.name,
      ...(item.path ? { item: absoluteUrl(item.path) } : {}),
    })),
  };
}

// The homepage FAQ, surfaced as a FAQPage for rich results. Defaults to the
// authoritative English copy in `lib/faq.ts`; callers can pass locale-resolved
// `{ q, a }` items (built from the message catalog) to localize the schema.
export function faqSchema(
  items: { q: string; a: string }[] = FAQS
): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: { "@type": "Answer", text: item.a },
    })),
  };
}
