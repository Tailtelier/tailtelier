import type { MetadataRoute } from "next";
import { SITE_DESCRIPTION, SITE_NAME } from "@/lib/seo";

// Generates /manifest.webmanifest — the PWA web app manifest. Improves the
// mobile "add to home screen" experience and gives crawlers a richer sense of
// the brand. Icons reuse the app-root icon assets served from the site root.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: `${SITE_NAME} — Handcrafted Pet Keepsakes`,
    short_name: SITE_NAME,
    description: SITE_DESCRIPTION,
    start_url: "/",
    display: "standalone",
    background_color: "#f7f3ec",
    theme_color: "#8a6d3f",
    icons: [
      {
        src: "/icon.png",
        sizes: "any",
        type: "image/png",
      },
      {
        src: "/apple-icon.png",
        sizes: "180x180",
        type: "image/png",
      },
    ],
  };
}
