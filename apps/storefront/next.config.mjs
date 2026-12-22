import path from "node:path";
import { fileURLToPath } from "node:url";
import createNextIntlPlugin from "next-intl/plugin";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const withNextIntl = createNextIntlPlugin("./i18n/request.ts");

// Baseline security response headers applied to every route. These are the
// safe, framework-agnostic hardening headers that don't require per-request
// nonces. A full Content-Security-Policy is intentionally left out for now:
// Emotion injects inline <style> and Next.js injects inline bootstrap scripts,
// so a strict CSP needs nonce plumbing through the App Router — worth doing as
// a follow-up, but not safe to bolt on blindly here.
const securityHeaders = [
  // Disallow being framed — defends against clickjacking. `frame-ancestors`
  // is the modern equivalent; both are sent for broad browser coverage.
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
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
