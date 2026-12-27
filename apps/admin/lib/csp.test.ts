import { describe, it, expect } from "vitest";
import {
  ADMIN_API_CSP,
  ADMIN_HSTS_HEADER,
  ADMIN_NONCE_HEADER,
  buildAdminCsp,
  generateCspNonce,
} from "@/lib/csp";

describe("admin CSP helpers", () => {
  it("generates unique 128-bit base64 nonces", () => {
    const a = generateCspNonce();
    const b = generateCspNonce();

    expect(a).not.toBe(b);
    expect(a).toMatch(/^[A-Za-z0-9+/]+=*$/);
    expect(Buffer.from(a, "base64").byteLength).toBe(16);
    expect(Buffer.from(b, "base64").byteLength).toBe(16);
  });

  it("builds a strict production CSP with per-request nonce and required origins", () => {
    const nonce = "abc123XYZ+/=";
    const csp = buildAdminCsp(nonce, { isDev: false });
    const directives = csp.split("; ");

    expect(directives).toContain("default-src 'self'");
    expect(directives).toContain(
      `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'`
    );
    expect(directives).toContain(`style-src 'self' 'nonce-${nonce}'`);
    expect(directives).toContain("style-src-attr 'unsafe-inline'");
    expect(directives).toContain(
      "img-src 'self' blob: https://*.public.blob.vercel-storage.com https://www.google.com https://*.gstatic.com"
    );
    expect(directives).toContain("font-src 'self'");
    expect(directives).toContain(
      "connect-src 'self' https://vercel.com/api/blob https://vercel.com/api/blob/ https://*.blob.vercel-storage.com"
    );
    expect(directives).toContain("object-src 'none'");
    expect(directives).toContain("base-uri 'self'");
    expect(directives).toContain("form-action 'self'");
    expect(directives).toContain("frame-src 'none'");
    expect(directives).toContain("frame-ancestors 'none'");
    expect(directives).toContain("upgrade-insecure-requests");

    expect(csp).not.toContain("'unsafe-eval'");
    expect(csp).not.toContain("data:");
  });

  it("permits 'unsafe-eval' and omits upgrade-insecure-requests in development", () => {
    const nonce = "dev-nonce";
    const csp = buildAdminCsp(nonce, { isDev: true });
    const directives = csp.split("; ");

    expect(directives).toContain(
      `script-src 'self' 'nonce-${nonce}' 'strict-dynamic' 'unsafe-eval'`
    );
    expect(directives).not.toContain("upgrade-insecure-requests");
  });

  it("exports expected header constants", () => {
    expect(ADMIN_NONCE_HEADER).toBe("x-nonce");
    expect(ADMIN_HSTS_HEADER).toBe("max-age=63072000; includeSubDomains");
    expect(ADMIN_API_CSP).toBe(
      "default-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'"
    );
  });
});
