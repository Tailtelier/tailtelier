import localFont from "next/font/local";

// Self-hosted variable WOFF2 fonts (OFL-1.1, sourced from Fontsource v6.0.0)
// loaded via `next/font/local` so builds never depend on live Google Fonts
// fetches (avoiding intermittent build failures from vercel/next.js#99114 when
// Google Fonts serves extensionless `/l/font?kit=...` URLs).
//
// The root layout (`app/[locale]/layout.tsx`) sets these CSS variables on its
// <html> element so `--font-*` references in styled components resolve
// everywhere.
export const fraunces = localFont({
  src: "../../../packages/shared/src/fonts/fraunces-latin-wght-normal.woff2",
  weight: "100 900",
  style: "normal",
  variable: "--font-fraunces",
  display: "swap",
  adjustFontFallback: "Times New Roman",
});

export const inter = localFont({
  src: "../../../packages/shared/src/fonts/inter-latin-wght-normal.woff2",
  weight: "100 900",
  style: "normal",
  variable: "--font-inter",
  display: "swap",
  adjustFontFallback: "Arial",
});

export const fontVariables = `${fraunces.variable} ${inter.variable}`;
