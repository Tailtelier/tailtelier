import { Figtree, Fraunces, Gloock, Inter } from "next/font/google";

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

// The home page: a high-contrast display serif for headlines and a warm,
// modern sans for everything people read or press.
export const gloock = Gloock({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-gloock",
  display: "swap",
});

export const figtree = Figtree({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-figtree",
  display: "swap",
});

export const fontVariables = `${fraunces.variable} ${inter.variable} ${gloock.variable} ${figtree.variable}`;
