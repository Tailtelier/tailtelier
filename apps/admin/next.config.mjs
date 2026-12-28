import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Baseline security headers for the standalone studio admin origin. In addition
// to the storefront headers, every admin response instructs search engines and
// intermediaries not to index or archive the portal, and non-static responses
// disable browser and shared caching.
//
// Document routes receive a per-request nonce-based `Content-Security-Policy`
// from `apps/admin/middleware.ts`; keeping a global static CSP here would emit
// a second CSP header and cause browsers to intersect both policies. Instead,
// a strict fallback CSP is applied below only to routes excluded from
// middleware (`/api/:path*` and `/robots.txt`).
const securityHeaders = [
  {
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains",
  },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), interest-cohort=()",
  },
  { key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" },
];

const apiContentSecurityPolicy =
  "default-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'";

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  transpilePackages: ["@tailtelier/shared"],
  // Trace files from the monorepo root so Vercel serverless builds include
  // workspace dependencies from packages/shared.
  outputFileTracingRoot: path.join(__dirname, "../.."),
  compiler: { emotion: true },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      {
        source: "/api/:path*",
        headers: [
          { key: "Content-Security-Policy", value: apiContentSecurityPolicy },
        ],
      },
      {
        source: "/robots.txt",
        headers: [
          { key: "Content-Security-Policy", value: apiContentSecurityPolicy },
        ],
      },
      {
        source: "/((?!_next/static|_next/image).*)",
        headers: [{ key: "Cache-Control", value: "private, no-store" }],
      },
    ];
  },
};

export default nextConfig;
