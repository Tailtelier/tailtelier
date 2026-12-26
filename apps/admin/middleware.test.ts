import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";

const mocks = vi.hoisted(() => ({
  env: {
    ADMIN_PASSWORD: "super-secret-studio" as string | undefined,
  },
}));

vi.mock("@/lib/env", () => ({ env: mocks.env }));

import { ADMIN_COOKIE, createAdminSession } from "@/lib/auth";
import {
  ADMIN_NOINDEX_HEADER,
  ADMIN_NO_STORE_HEADER,
} from "@/lib/security-headers";
import { middleware } from "@/middleware";

const PASSWORD = "super-secret-studio";

function makeRequest(pathname: string, cookieHeader?: string): NextRequest {
  const headers = new Headers();
  if (cookieHeader !== undefined) {
    headers.set("cookie", cookieHeader);
  }
  return new NextRequest(`http://localhost:4322${pathname}`, { headers });
}

function expectAdminHeaders(res: Response) {
  expect(res.headers.get("X-Robots-Tag")).toBe(ADMIN_NOINDEX_HEADER);
  expect(res.headers.get("Cache-Control")).toBe(ADMIN_NO_STORE_HEADER);
}

beforeEach(() => {
  mocks.env.ADMIN_PASSWORD = PASSWORD;
});

describe("admin middleware", () => {
  it("returns 404 with admin headers when ADMIN_PASSWORD is unset", async () => {
    mocks.env.ADMIN_PASSWORD = undefined;

    const res = await middleware(makeRequest("/orders"));

    expect(res.status).toBe(404);
    expect(await res.text()).toBe("Not found");
    expectAdminHeaders(res);
  });

  it("passes through /login with admin headers", async () => {
    const res = await middleware(makeRequest("/login"));

    expect(res.status).toBe(200);
    expect(res.headers.get("x-middleware-next")).toBe("1");
    expectAdminHeaders(res);
  });

  it("redirects unauthenticated requests to /login with from param and admin headers", async () => {
    const res = await middleware(makeRequest("/orders"));

    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toBe(
      "http://localhost:4322/login?from=%2Forders"
    );
    expectAdminHeaders(res);
  });

  it("redirects unauthenticated root requests to /login without from param and with admin headers", async () => {
    const res = await middleware(makeRequest("/"));

    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toBe("http://localhost:4322/login");
    expectAdminHeaders(res);
  });

  it("redirects authenticated root requests to /orders with admin headers", async () => {
    const token = await createAdminSession(PASSWORD, Date.now());
    const res = await middleware(makeRequest("/", `${ADMIN_COOKIE}=${token}`));

    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toBe("http://localhost:4322/orders");
    expectAdminHeaders(res);
  });

  it("passes through authenticated /orders requests with admin headers", async () => {
    const token = await createAdminSession(PASSWORD, Date.now());
    const res = await middleware(
      makeRequest("/orders", `${ADMIN_COOKIE}=${token}`)
    );

    expect(res.status).toBe(200);
    expect(res.headers.get("x-middleware-next")).toBe("1");
    expectAdminHeaders(res);
  });
});
