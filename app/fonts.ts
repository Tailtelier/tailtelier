import { Bodoni_Moda, Fraunces, Inter, Spectral } from "next/font/google";

// Shared next/font instances. Both root layouts — the localized storefront
// (`app/[locale]/layout.tsx`) and the self-contained admin portal
// (`app/admin/layout.tsx`) — set these CSS variables on their <html> element so
// the inlined `--font-*` references in styled components resolve everywhere.
export const fraunces = Fraunces({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-fraunces",
  display: "swap",
});

export const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-inter",
  display: "swap",
});

// The landing page's engraver's-proof world: an engraved didone for display
// and a screen-built text serif for reading.
export const bodoni = Bodoni_Moda({
  subsets: ["latin"],
  style: ["normal", "italic"],
  axes: ["opsz"],
  variable: "--font-bodoni",
  display: "swap",
});

export const spectral = Spectral({
  subsets: ["latin"],
  weight: ["300", "400", "500"],
  style: ["normal", "italic"],
  variable: "--font-spectral",
  display: "swap",
});

export const fontVariables = `${fraunces.variable} ${inter.variable} ${bodoni.variable} ${spectral.variable}`;
