import { describe, it, expect } from "vitest";
import { NextResponse } from "next/server";
import { ADMIN_API_CSP } from "@/lib/csp";
import {
  ADMIN_NOINDEX_HEADER,
  ADMIN_NO_STORE_HEADER,
  ADMIN_RESPONSE_HEADERS,
  applyAdminResponseHeaders,
} from "@/lib/security-headers";

describe("security-headers", () => {
  it("exports the expected non-indexing, non-caching, and API CSP header values", () => {
    expect(ADMIN_NOINDEX_HEADER).toBe("noindex, nofollow, noarchive");
    expect(ADMIN_NO_STORE_HEADER).toBe("private, no-store");
    expect(ADMIN_RESPONSE_HEADERS).toEqual({
      "X-Robots-Tag": "noindex, nofollow, noarchive",
      "Cache-Control": "private, no-store",
      "Content-Security-Policy": ADMIN_API_CSP,
    });
  });

  it("stamps admin headers and default API CSP onto a Response while preserving status and body", async () => {
    const res = new Response(JSON.stringify({ ok: true }), {
      status: 201,
      headers: {
        "Content-Type": "application/json",
        "Cache-Control": "public, max-age=3600",
      },
    });

    const returned = applyAdminResponseHeaders(res);

    expect(returned).toBe(res);
    expect(returned.status).toBe(201);
    expect(returned.headers.get("X-Robots-Tag")).toBe(ADMIN_NOINDEX_HEADER);
    expect(returned.headers.get("Cache-Control")).toBe(ADMIN_NO_STORE_HEADER);
    expect(returned.headers.get("Content-Security-Policy")).toBe(ADMIN_API_CSP);
    expect(returned.headers.get("Content-Type")).toBe("application/json");
    expect(await returned.json()).toEqual({ ok: true });
  });

  it("stamps a custom per-request CSP onto a NextResponse while preserving cookies", () => {
    const res = NextResponse.next();
    res.cookies.set("test_cookie", "1");
    const customCsp = "default-src 'self'; script-src 'nonce-abc'";

    const returned = applyAdminResponseHeaders(res, { csp: customCsp });

    expect(returned).toBe(res);
    expect(returned.headers.get("X-Robots-Tag")).toBe(ADMIN_NOINDEX_HEADER);
    expect(returned.headers.get("Cache-Control")).toBe(ADMIN_NO_STORE_HEADER);
    expect(returned.headers.get("Content-Security-Policy")).toBe(customCsp);
    expect(returned.cookies.get("test_cookie")?.value).toBe("1");
  });
});
