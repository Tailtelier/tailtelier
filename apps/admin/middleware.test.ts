import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";

const mocks = vi.hoisted(() => ({
  env: {
    DATABASE_URL: "postgresql://user:pass@host/db" as string | undefined,
    BETTER_AUTH_SECRET: "a1b2c3d4e5f6g7h8i9j0k1l2m3n4o5p6" as
      | string
      | undefined,
    BETTER_AUTH_URL: "https://admin.tailtelier.com" as string | undefined,
    NODE_ENV: "production" as string | undefined,
  },
}));

vi.mock("@/lib/env", () => ({
  env: mocks.env,
  isAdminAuthConfigured: (e = mocks.env) =>
    Boolean(e.DATABASE_URL && e.BETTER_AUTH_SECRET),
}));

import { ADMIN_NONCE_HEADER } from "@/lib/csp";
import {
  ADMIN_NOINDEX_HEADER,
  ADMIN_NO_STORE_HEADER,
} from "@/lib/security-headers";
import { middleware } from "@/middleware";

function makeRequest(pathname: string, cookie?: string): NextRequest {
  const headers = new Headers();
  if (cookie) headers.set("cookie", cookie);
  return new NextRequest(`https://admin.tailtelier.com${pathname}`, {
    headers,
  });
}

function extractNonce(csp: string | null): string {
  expect(csp).toBeTruthy();
  const match = csp!.match(/'nonce-([A-Za-z0-9+/=]+)'/);
  expect(match).not.toBeNull();
  return match![1];
}

function expectAdminHeaders(res: Response, { isDev = false } = {}) {
  expect(res.headers.get("X-Robots-Tag")).toBe(ADMIN_NOINDEX_HEADER);
  expect(res.headers.get("Cache-Control")).toBe(ADMIN_NO_STORE_HEADER);
  const csp = res.headers.get("Content-Security-Policy");
  const nonce = extractNonce(csp);
  expect(csp).toContain("default-src 'self'");
  expect(csp).toContain(`script-src 'self' 'nonce-${nonce}' 'strict-dynamic'`);
  expect(csp).toContain(`style-src 'self' 'nonce-${nonce}'`);
  expect(csp).toContain("object-src 'none'");
  expect(csp).toContain("base-uri 'self'");
  expect(csp).toContain("form-action 'self'");
  expect(csp).toContain("frame-ancestors 'none'");
  if (isDev) {
    expect(csp).toContain("'unsafe-eval'");
    expect(csp).not.toContain("upgrade-insecure-requests");
  } else {
    expect(csp).not.toContain("'unsafe-eval'");
    expect(csp).toContain("upgrade-insecure-requests");
  }
  return { csp: csp!, nonce };
}

beforeEach(() => {
  mocks.env.DATABASE_URL = "postgresql://user:pass@host/db";
  mocks.env.BETTER_AUTH_SECRET = "a1b2c3d4e5f6g7h8i9j0k1l2m3n4o5p6";
  mocks.env.BETTER_AUTH_URL = "https://admin.tailtelier.com";
  mocks.env.NODE_ENV = "production";
});

describe("admin middleware", () => {
  it("returns 404 with admin headers when auth env vars are missing", async () => {
    mocks.env.BETTER_AUTH_SECRET = undefined;
    const res = middleware(makeRequest("/orders"));
    expect(res.status).toBe(404);
    expect(await res.text()).toBe("Not found");
    expectAdminHeaders(res);
  });

  it("allows /login, /mfa-setup, and /reset-password through without a session cookie, forwarding unique CSP nonces", () => {
    const loginRes = middleware(makeRequest("/login"));
    expect(loginRes.status).toBe(200);
    expect(loginRes.headers.get("x-middleware-next")).toBe("1");
    const loginHeaders = expectAdminHeaders(loginRes);
    expect(
      loginRes.headers.get(`x-middleware-request-${ADMIN_NONCE_HEADER}`)
    ).toBe(loginHeaders.nonce);
    expect(
      loginRes.headers.get("x-middleware-request-content-security-policy")
    ).toBe(loginHeaders.csp);

    const mfaRes = middleware(makeRequest("/mfa-setup"));
    expect(mfaRes.status).toBe(200);
    expect(mfaRes.headers.get("x-middleware-next")).toBe("1");
    const mfaHeaders = expectAdminHeaders(mfaRes);
    expect(mfaHeaders.nonce).not.toBe(loginHeaders.nonce);

    const resetRes = middleware(makeRequest("/reset-password?token=abc"));
    expect(resetRes.status).toBe(200);
    expect(resetRes.headers.get("x-middleware-next")).toBe("1");
    expectAdminHeaders(resetRes);
  });

  it("redirects unauthenticated page requests to /login with return path and admin headers", () => {
    const res = middleware(makeRequest("/orders/ord_123"));
    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toBe(
      "https://admin.tailtelier.com/login?from=%2Forders%2Ford_123"
    );
    expectAdminHeaders(res);

    const rootRes = middleware(makeRequest("/"));
    expect(rootRes.status).toBe(307);
    expect(rootRes.headers.get("location")).toBe(
      "https://admin.tailtelier.com/login"
    );
    expectAdminHeaders(rootRes);
  });

  it("recognizes the __Host- prefixed session cookie in production and rejects unprefixed or __Secure- cookies", () => {
    // Plain unprefixed cookie must NOT satisfy production __Host- cookie check.
    const unprefixed = middleware(
      makeRequest("/orders", "tailtelier_admin.session_token=tok.sig")
    );
    expect(unprefixed.status).toBe(307);
    expect(unprefixed.headers.get("location")).toContain("/login");
    expectAdminHeaders(unprefixed);

    // __Secure- variant must also NOT satisfy __Host- cookie check.
    const securePrefixed = middleware(
      makeRequest("/orders", "__Secure-tailtelier_admin.session_token=tok.sig")
    );
    expect(securePrefixed.status).toBe(307);
    expect(securePrefixed.headers.get("location")).toContain("/login");
    expectAdminHeaders(securePrefixed);

    // Properly prefixed __Host- cookie passes through to Server Component guard.
    const prefixed = middleware(
      makeRequest("/orders", "__Host-tailtelier_admin.session_token=tok.sig")
    );
    expect(prefixed.status).toBe(200);
    expect(prefixed.headers.get("x-middleware-next")).toBe("1");
    const prefixedHeaders = expectAdminHeaders(prefixed);
    expect(
      prefixed.headers.get(`x-middleware-request-${ADMIN_NONCE_HEADER}`)
    ).toBe(prefixedHeaders.nonce);

    // Authenticated root redirects to /orders.
    const rootRes = middleware(
      makeRequest("/", "__Host-tailtelier_admin.session_token=tok.sig")
    );
    expect(rootRes.status).toBe(307);
    expect(rootRes.headers.get("location")).toBe(
      "https://admin.tailtelier.com/orders"
    );
    expectAdminHeaders(rootRes);
  });

  it("reads the unprefixed session cookie over plain HTTP in local dev with dev CSP", () => {
    mocks.env.BETTER_AUTH_URL = "http://localhost:4322";
    mocks.env.NODE_ENV = "development";

    const res = middleware(
      makeRequest("/orders", "tailtelier_admin.session_token=tok.sig")
    );
    expect(res.status).toBe(200);
    expectAdminHeaders(res, { isDev: true });
  });
});
