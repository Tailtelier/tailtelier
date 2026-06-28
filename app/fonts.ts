import { Fraunces, Inter } from "next/font/google";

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

export const fontVariables = `${fraunces.variable} ${inter.variable}`;
