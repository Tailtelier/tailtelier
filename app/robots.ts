import type { MetadataRoute } from "next";
import { absoluteUrl } from "@/lib/seo";

// Generates /robots.txt. Crawlers may index the marketing and shop pages but
// are kept out of the admin portal, API routes, and customer-private flows
// (checkout, individual orders) which carry no SEO value and shouldn't
// surface in search results. (The cart is a header drawer, not a route.)
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/admin", "/api", "/checkout", "/orders"],
    },
    sitemap: absoluteUrl("/sitemap.xml"),
    host: absoluteUrl("/"),
  };
}
