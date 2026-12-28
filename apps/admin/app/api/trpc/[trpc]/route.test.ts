import { describe, it, expect, vi, beforeEach } from "vitest";
import type { AdminSessionResult } from "@/lib/session";

const mocks = vi.hoisted(() => ({
  requireAdminSession: vi.fn<() => Promise<AdminSessionResult>>(),
  listOrders: vi.fn(),
}));

vi.mock("@/lib/session", () => ({
  requireAdminSession: mocks.requireAdminSession,
}));
vi.mock("@tailtelier/shared/db/orders", () => ({
  listOrders: mocks.listOrders,
  getOrderById: vi.fn(),
  updateOrderStatus: vi.fn(),
  setOrderTracking: vi.fn(),
  recordRefund: vi.fn(),
}));

import { ADMIN_API_CSP } from "@/lib/csp";
import {
  ADMIN_NOINDEX_HEADER,
  ADMIN_NO_STORE_HEADER,
} from "@/lib/security-headers";
import { GET, POST } from "@/app/api/trpc/[trpc]/route";

const AUTHENTICATED_SESSION: AdminSessionResult = {
  status: "authenticated",
  user: {
    id: "u1",
    email: "founder@tailtelier.com",
    name: "Founder",
    twoFactorEnabled: true,
  },
  session: {
    id: "s1",
    token: "tok",
    expiresAt: new Date(Date.now() + 60_000),
    authMethod: "totp",
  },
  mfaMethod: "totp",
  hasPasskey: false,
  hasGoogleAccount: false,
  hasCredentialAccount: true,
};

function expectAdminHeaders(res: Response) {
  expect(res.headers.get("X-Robots-Tag")).toBe(ADMIN_NOINDEX_HEADER);
  expect(res.headers.get("Cache-Control")).toBe(ADMIN_NO_STORE_HEADER);
  expect(res.headers.get("Content-Security-Policy")).toBe(ADMIN_API_CSP);
}

beforeEach(() => {
  mocks.requireAdminSession.mockReset();
  mocks.requireAdminSession.mockResolvedValue(AUTHENTICATED_SESSION);
  mocks.listOrders.mockReset();
  mocks.listOrders.mockResolvedValue({ orders: [], total: 0 });
});

describe("/api/trpc/[trpc] route handler", () => {
  it("sets admin headers on 401 unauthorized GET responses", async () => {
    mocks.requireAdminSession.mockResolvedValue({ status: "unauthenticated" });
    const req = new Request(
      "http://localhost:4322/api/trpc/admin.listOrders",
      { method: "GET" }
    );

    const res = await GET(req);

    expect(res.status).toBe(401);
    expectAdminHeaders(res);
    const body = await res.json();
    expect(body.error?.message).toBe("Admin sign-in required.");
  });

  it("sets admin headers on 403 MFA-required GET responses", async () => {
    mocks.requireAdminSession.mockResolvedValue({
      status: "mfa_required",
      user: {
        id: "u1",
        email: "founder@tailtelier.com",
        name: "Founder",
        twoFactorEnabled: false,
      },
      session: {
        id: "s1",
        token: "tok",
        expiresAt: new Date(Date.now() + 60_000),
        authMethod: "password",
      },
      hasPasskey: false,
      hasGoogleAccount: false,
      hasCredentialAccount: true,
    });
    const req = new Request(
      "http://localhost:4322/api/trpc/admin.listOrders",
      { method: "GET" }
    );

    const res = await GET(req);

    expect(res.status).toBe(403);
    expectAdminHeaders(res);
    const body = await res.json();
    expect(body.error?.message).toBe("MFA enrollment required.");
  });

  it("sets admin headers on 200 authenticated GET responses without breaking JSON", async () => {
    const req = new Request(
      "http://localhost:4322/api/trpc/admin.listOrders",
      { method: "GET" }
    );

    const res = await GET(req);

    expect(res.status).toBe(200);
    expectAdminHeaders(res);
    const body = await res.json();
    expect(body.result?.data).toEqual({
      orders: [],
      total: 0,
      page: 0,
      pageSize: 20,
      pageCount: 1,
    });
  });

  it("sets admin headers on 400 validation error POST responses", async () => {
    const req = new Request(
      "http://localhost:4322/api/trpc/admin.updateStatus",
      {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ id: "", status: "not_a_real_status" }),
      }
    );

    const res = await POST(req);

    expect(res.status).toBe(400);
    expectAdminHeaders(res);
    const body = await res.json();
    expect(body.error?.data?.code).toBe("BAD_REQUEST");
  });

  it("sets admin headers on 404 unknown procedure responses", async () => {
    const req = new Request(
      "http://localhost:4322/api/trpc/admin.doesNotExist",
      { method: "GET" }
    );

    const res = await GET(req);

    expect(res.status).toBe(404);
    expectAdminHeaders(res);
  });
});
