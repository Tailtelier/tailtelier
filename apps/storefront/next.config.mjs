import path from "node:path";
import { fileURLToPath } from "node:url";
import createNextIntlPlugin from "next-intl/plugin";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const withNextIntl = createNextIntlPlugin("./i18n/request.ts");

const isDev = process.env.NODE_ENV === "development";

// Static-preserving Content-Security-Policy for the public storefront.
// Public marketing and product pages use `generateStaticParams` +
// `setRequestLocale` so they are statically prerendered and CDN-cached
// (`x-vercel-cache: HIT`); per-request nonces would opt every public page into
// dynamic rendering. Instead, we lock down all fetch/navigation directives
// (`default-src 'self'`, `object-src 'none'`, `base-uri 'self'`,
// `form-action 'self'`, `frame-ancestors 'none'`, explicit Blob & favicon
// origins) while keeping `'unsafe-inline'` for Next.js static hydration
// scripts and Emotion styles. `apps/admin` enforces full per-request nonces.
const storefrontCsp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://*.public.blob.vercel-storage.com https://www.google.com https://*.gstatic.com",
  "font-src 'self'",
  "connect-src 'self' https://vercel.com/api/blob https://vercel.com/api/blob/ https://*.blob.vercel-storage.com",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-src 'self'",
  "frame-ancestors 'none'",
  ...(isDev ? [] : ["upgrade-insecure-requests"]),
].join("; ");

// Baseline security response headers applied to every storefront route.
const securityHeaders = [
  // Enforce HTTPS for 2 years across tailtelier.com and all subdomains.
  {
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains",
  },
  // Disallow being framed — defends against clickjacking. `frame-ancestors`
  // is the modern equivalent; both are sent for broad browser coverage.
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Content-Security-Policy", value: storefrontCsp },
  // Don't let browsers MIME-sniff responses into a different content type.
  { key: "X-Content-Type-Options", value: "nosniff" },
  // Send only the origin on cross-origin navigations; never leak full paths.
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // We don't use these powerful features anywhere — deny them outright.
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), interest-cohort=()",
  },
];

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  transpilePackages: ["@tailtelier/shared"],
  // Trace files from the monorepo root so Vercel serverless builds include
  // workspace dependencies from packages/shared.
  outputFileTracingRoot: path.join(__dirname, "../.."),
  // Enable the SWC Emotion transform so Emotion features that need a
  // compiler-level rewrite work — notably component selectors (referencing one
  // `styled` component inside another's styles, e.g. `${Eyebrow} { ... }` in
  // components/ui/Section.tsx). Without it, those selectors throw at render.
  compiler: { emotion: true },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default withNextIntl(nextConfig);
