import Image from "next/image";

import logo from "@/public/logo.png";

// The Tailtelier wordmark. The source asset already includes the brand name and
// "Handcrafted Pet Keepsakes" tagline, so it stands alone — callers no longer
// pair it with a separate text wordmark. `height` controls the rendered size;
// width scales automatically to preserve the artwork's aspect ratio.
export function Logo({ height = 30 }: { height?: number }) {
  return (
    <Image
      src={logo}
      alt="Tailtelier — Handcrafted Pet Keepsakes"
      priority
      style={{ height, width: "auto" }}
    />
  );
}
