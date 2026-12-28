import { describe, it, expect } from "vitest";
import nextConfig from "./next.config.mjs";
import { ADMIN_API_CSP, ADMIN_HSTS_HEADER } from "@/lib/csp";
import {
  ADMIN_NOINDEX_HEADER,
  ADMIN_NO_STORE_HEADER,
} from "@/lib/security-headers";

describe("admin next.config.mjs headers()", () => {
  it("applies HSTS, X-Robots-Tag, and baseline security headers to /:path* without a global CSP", async () => {
    expect(nextConfig.headers).toBeDefined();
    const rules = await nextConfig.headers!();

    const allPathsRule = rules.find((rule) => rule.source === "/:path*");
    expect(allPathsRule).toBeDefined();
    expect(allPathsRule?.headers).toEqual(
      expect.arrayContaining([
        { key: "Strict-Transport-Security", value: ADMIN_HSTS_HEADER },
        { key: "X-Frame-Options", value: "DENY" },
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "X-Robots-Tag", value: ADMIN_NOINDEX_HEADER },
      ])
    );

    // Document routes receive per-request nonce CSP from middleware.ts; a
    // global static CSP on /:path* would emit a duplicate CSP header.
    const cspOnAllPaths = allPathsRule?.headers.find(
      (h) => h.key.toLowerCase() === "content-security-policy"
    );
    expect(cspOnAllPaths).toBeUndefined();
  });

  it("applies strict fallback CSP to non-middleware routes (/api/:path* and /robots.txt)", async () => {
    expect(nextConfig.headers).toBeDefined();
    const rules = await nextConfig.headers!();

    for (const source of ["/api/:path*", "/robots.txt"]) {
      const rule = rules.find((r) => r.source === source);
      expect(rule, `expected CSP rule for ${source}`).toBeDefined();
      expect(rule?.headers).toEqual([
        { key: "Content-Security-Policy", value: ADMIN_API_CSP },
      ]);
    }
  });

  it("applies Cache-Control: private, no-store to all non-static routes and excludes _next/static and _next/image", async () => {
    expect(nextConfig.headers).toBeDefined();
    const rules = await nextConfig.headers!();

    const cacheRule = rules.find(
      (rule) => rule.source === "/((?!_next/static|_next/image).*)"
    );
    expect(cacheRule).toBeDefined();
    expect(cacheRule?.headers).toEqual([
      { key: "Cache-Control", value: ADMIN_NO_STORE_HEADER },
    ]);

    const matcher = new RegExp(`^${cacheRule!.source}$`);

    for (const path of [
      "/",
      "/login",
      "/orders",
      "/orders/ord_123",
      "/robots.txt",
      "/api/trpc/admin.listOrders",
      "/api/photo/upload",
    ]) {
      expect(matcher.test(path), `expected ${path} to match no-store rule`).toBe(
        true
      );
    }

    for (const staticPath of [
      "/_next/static/chunks/main-abc123.js",
      "/_next/static/css/app-def456.css",
      "/_next/static/media/inter-latin.woff2",
      "/_next/image",
    ]) {
      expect(
        matcher.test(staticPath),
        `expected ${staticPath} to be excluded from no-store rule`
      ).toBe(false);
    }
  });
});
