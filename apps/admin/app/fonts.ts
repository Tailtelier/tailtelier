import localFont from "next/font/local";

// Self-hosted variable WOFF2 fonts (OFL-1.1) loaded via `next/font/local` so
// builds never depend on live external font hosts and strict `font-src 'self'`
// CSP policies stay green.
export const publicSans = localFont({
  src: [
    {
      path: "../../../packages/shared/src/fonts/redesign/public-sans-latin.woff2",
      weight: "100 900",
      style: "normal",
    },
    {
      path: "../../../packages/shared/src/fonts/redesign/public-sans-latin-ext.woff2",
      weight: "100 900",
      style: "normal",
    },
  ],
  variable: "--font-sans",
  display: "swap",
  adjustFontFallback: "Arial",
});

export const jetbrainsMono = localFont({
  src: [
    {
      path: "../../../packages/shared/src/fonts/redesign/jetbrains-mono-latin.woff2",
      weight: "100 800",
      style: "normal",
    },
    {
      path: "../../../packages/shared/src/fonts/redesign/jetbrains-mono-latin-ext.woff2",
      weight: "100 800",
      style: "normal",
    },
  ],
  variable: "--font-mono",
  display: "swap",
  adjustFontFallback: false,
});

export const fontVariables = `${publicSans.variable} ${jetbrainsMono.variable}`;
