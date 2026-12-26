import { describe, it, expect, vi, beforeEach } from "vitest";

const mocks = vi.hoisted(() => ({
  env: {
    ADMIN_PASSWORD: "super-secret-studio" as string | undefined,
    NEXT_PUBLIC_SITE_URL: undefined as string | undefined,
    STRIPE_SECRET_KEY: undefined as string | undefined,
  },
  listOrders: vi.fn(),
}));

vi.mock("@/lib/env", () => ({ env: mocks.env }));
vi.mock("@tailtelier/shared/db/orders", () => ({
  listOrders: mocks.listOrders,
  getOrderById: vi.fn(),
  updateOrderStatus: vi.fn(),
  setOrderTracking: vi.fn(),
  recordRefund: vi.fn(),
}));

import { ADMIN_COOKIE, createAdminSession } from "@/lib/auth";
import {
  ADMIN_NOINDEX_HEADER,
  ADMIN_NO_STORE_HEADER,
} from "@/lib/security-headers";
import { GET, POST } from "@/app/api/trpc/[trpc]/route";

const PASSWORD = "super-secret-studio";

function expectAdminHeaders(res: Response) {
  expect(res.headers.get("X-Robots-Tag")).toBe(ADMIN_NOINDEX_HEADER);
  expect(res.headers.get("Cache-Control")).toBe(ADMIN_NO_STORE_HEADER);
}

beforeEach(() => {
  mocks.env.ADMIN_PASSWORD = PASSWORD;
  mocks.listOrders.mockReset();
  mocks.listOrders.mockResolvedValue({ orders: [], total: 0 });
});

describe("/api/trpc/[trpc] route handler", () => {
  it("sets admin headers on 401 unauthorized GET responses", async () => {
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

  it("sets admin headers on 200 authenticated GET responses without breaking JSON", async () => {
    const token = await createAdminSession(PASSWORD, Date.now());
    const req = new Request(
      "http://localhost:4322/api/trpc/admin.listOrders",
      {
        method: "GET",
        headers: { cookie: `${ADMIN_COOKIE}=${token}` },
      }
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
    const token = await createAdminSession(PASSWORD, Date.now());
    const req = new Request(
      "http://localhost:4322/api/trpc/admin.updateStatus",
      {
        method: "POST",
        headers: {
          "content-type": "application/json",
          cookie: `${ADMIN_COOKIE}=${token}`,
        },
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
    const token = await createAdminSession(PASSWORD, Date.now());
    const req = new Request(
      "http://localhost:4322/api/trpc/admin.doesNotExist",
      {
        method: "GET",
        headers: { cookie: `${ADMIN_COOKIE}=${token}` },
      }
    );

    const res = await GET(req);

    expect(res.status).toBe(404);
    expectAdminHeaders(res);
  });
});
