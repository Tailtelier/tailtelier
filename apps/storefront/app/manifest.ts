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
    background_color: "#0f1012",
    theme_color: "#c9b896",
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
      },
      {
        src: "/icon.png",
        sizes: "512x512",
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
