import type { MetadataRoute } from "next";
import { absoluteUrl } from "@/lib/seo";

// Generates /robots.txt. Crawlers may index the marketing and shop pages but
// are kept out of the admin portal, API routes, and customer-private flows
// (cart, checkout, individual orders) which carry no SEO value and shouldn't
// surface in search results.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/admin", "/api", "/cart", "/checkout", "/orders"],
    },
    sitemap: absoluteUrl("/sitemap.xml"),
    host: absoluteUrl("/"),
  };
}
