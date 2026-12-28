import { describe, it, expect } from "vitest";
import nextConfig from "./next.config.mjs";

describe("storefront next.config.mjs headers()", () => {
  it("applies HSTS, strict static CSP, and baseline security headers to /:path*", async () => {
    expect(nextConfig.headers).toBeDefined();
    const rules = await nextConfig.headers!();

    const allPathsRule = rules.find((rule) => rule.source === "/:path*");
    expect(allPathsRule).toBeDefined();
    expect(allPathsRule?.headers).toEqual(
      expect.arrayContaining([
        {
          key: "Strict-Transport-Security",
          value: "max-age=63072000; includeSubDomains",
        },
        { key: "X-Frame-Options", value: "DENY" },
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      ])
    );

    const cspHeader = allPathsRule?.headers.find(
      (h) => h.key === "Content-Security-Policy"
    );
    expect(cspHeader).toBeDefined();
    const directives = cspHeader!.value.split("; ");

    expect(directives).toContain("default-src 'self'");
    expect(directives).toContain("script-src 'self' 'unsafe-inline'");
    expect(directives).toContain("style-src 'self' 'unsafe-inline'");
    expect(directives).toContain(
      "img-src 'self' data: blob: https://*.public.blob.vercel-storage.com https://www.google.com https://*.gstatic.com"
    );
    expect(directives).toContain("font-src 'self'");
    expect(directives).toContain(
      "connect-src 'self' https://vercel.com/api/blob https://vercel.com/api/blob/ https://*.blob.vercel-storage.com"
    );
    expect(directives).toContain("object-src 'none'");
    expect(directives).toContain("base-uri 'self'");
    expect(directives).toContain("form-action 'self'");
    expect(directives).toContain("frame-src 'self'");
    expect(directives).toContain("frame-ancestors 'none'");
    expect(directives).toContain("upgrade-insecure-requests");
    expect(cspHeader!.value).not.toContain("'unsafe-eval'");
  });
});
