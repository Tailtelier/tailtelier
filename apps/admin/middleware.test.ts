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

import { middleware } from "@/middleware";

function makeRequest(pathname: string, cookie?: string): NextRequest {
  const headers = new Headers();
  if (cookie) headers.set("cookie", cookie);
  return new NextRequest(`https://admin.tailtelier.com${pathname}`, {
    headers,
  });
}

beforeEach(() => {
  mocks.env.DATABASE_URL = "postgresql://user:pass@host/db";
  mocks.env.BETTER_AUTH_SECRET = "a1b2c3d4e5f6g7h8i9j0k1l2m3n4o5p6";
  mocks.env.BETTER_AUTH_URL = "https://admin.tailtelier.com";
  mocks.env.NODE_ENV = "production";
});

describe("admin middleware", () => {
  it("returns 404 when auth env vars are missing", () => {
    mocks.env.BETTER_AUTH_SECRET = undefined;
    const res = middleware(makeRequest("/orders"));
    expect(res.status).toBe(404);
  });

  it("allows /login and /mfa-setup through without a session cookie", () => {
    expect(middleware(makeRequest("/login")).status).toBe(200);
    expect(middleware(makeRequest("/mfa-setup")).status).toBe(200);
  });

  it("redirects unauthenticated page requests to /login with return path", () => {
    const res = middleware(makeRequest("/orders/ord_123"));
    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toBe(
      "https://admin.tailtelier.com/login?from=%2Forders%2Ford_123"
    );

    const rootRes = middleware(makeRequest("/"));
    expect(rootRes.status).toBe(307);
    expect(rootRes.headers.get("location")).toBe(
      "https://admin.tailtelier.com/login"
    );
  });

  it("recognizes the __Host- prefixed session cookie in production and rejects unprefixed or __Secure- cookies", () => {
    // Plain unprefixed cookie must NOT satisfy production __Host- cookie check.
    const unprefixed = middleware(
      makeRequest("/orders", "tailtelier_admin.session_token=tok.sig")
    );
    expect(unprefixed.status).toBe(307);
    expect(unprefixed.headers.get("location")).toContain("/login");

    // __Secure- variant must also NOT satisfy __Host- cookie check.
    const securePrefixed = middleware(
      makeRequest("/orders", "__Secure-tailtelier_admin.session_token=tok.sig")
    );
    expect(securePrefixed.status).toBe(307);
    expect(securePrefixed.headers.get("location")).toContain("/login");

    // Properly prefixed __Host- cookie passes through to Server Component guard.
    const prefixed = middleware(
      makeRequest("/orders", "__Host-tailtelier_admin.session_token=tok.sig")
    );
    expect(prefixed.status).toBe(200);

    // Authenticated root redirects to /orders.
    const rootRes = middleware(
      makeRequest("/", "__Host-tailtelier_admin.session_token=tok.sig")
    );
    expect(rootRes.status).toBe(307);
    expect(rootRes.headers.get("location")).toBe(
      "https://admin.tailtelier.com/orders"
    );
  });

  it("reads the unprefixed session cookie over plain HTTP in local dev", () => {
    mocks.env.BETTER_AUTH_URL = "http://localhost:4322";
    mocks.env.NODE_ENV = "development";

    const res = middleware(
      makeRequest("/orders", "tailtelier_admin.session_token=tok.sig")
    );
    expect(res.status).toBe(200);
  });
});
