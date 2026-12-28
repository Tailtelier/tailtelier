import localFont from "next/font/local";

// Self-hosted WOFF2 fonts loaded via `next/font/local` so builds and runtime
// stay strictly `font-src 'self'` compliant with zero external font requests.
export const caladea = localFont({
  src: [
    {
      path: "../../../packages/shared/src/fonts/redesign/caladea-400-latin.woff2",
      weight: "400",
      style: "normal",
    },
    {
      path: "../../../packages/shared/src/fonts/redesign/caladea-400-italic-latin.woff2",
      weight: "400",
      style: "italic",
    },
    {
      path: "../../../packages/shared/src/fonts/redesign/caladea-700-latin.woff2",
      weight: "700",
      style: "normal",
    },
    {
      path: "../../../packages/shared/src/fonts/redesign/caladea-700-italic-latin.woff2",
      weight: "700",
      style: "italic",
    },
  ],
  variable: "--font-display",
  display: "swap",
  adjustFontFallback: "Times New Roman",
});

export const hankenGrotesk = localFont({
  src: "../../../packages/shared/src/fonts/redesign/hanken-grotesk-latin.woff2",
  weight: "400 700",
  style: "normal",
  variable: "--font-sans",
  display: "swap",
  adjustFontFallback: "Arial",
});

export const jetbrainsMono = localFont({
  src: "../../../packages/shared/src/fonts/redesign/jetbrains-mono-latin.woff2",
  weight: "400 600",
  style: "normal",
  variable: "--font-mono",
  display: "swap",
});

export const fontVariables = `${caladea.variable} ${hankenGrotesk.variable} ${jetbrainsMono.variable}`;
