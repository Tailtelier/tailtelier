import type { MetadataRoute } from "next";

// Disallow all crawlers across the entire admin origin.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      disallow: "/",
    },
  };
}
