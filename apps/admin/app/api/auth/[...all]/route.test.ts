import { describe, it, expect, vi, beforeEach } from "vitest";

const mocks = vi.hoisted(() => ({
  auth: null as { handler: (req: Request) => Promise<Response> } | null,
  getHandler: vi.fn<(req: Request) => Promise<Response>>(),
  postHandler: vi.fn<(req: Request) => Promise<Response>>(),
}));

vi.mock("@/lib/auth", () => ({
  getAuthOrNull: () => mocks.auth,
}));

vi.mock("better-auth/next-js", () => ({
  toNextJsHandler: () => ({
    GET: mocks.getHandler,
    POST: mocks.postHandler,
  }),
}));

import { ADMIN_API_CSP } from "@/lib/csp";
import {
  ADMIN_NOINDEX_HEADER,
  ADMIN_NO_STORE_HEADER,
} from "@/lib/security-headers";
import { GET, POST } from "@/app/api/auth/[...all]/route";

function expectAdminHeaders(res: Response) {
  expect(res.headers.get("X-Robots-Tag")).toBe(ADMIN_NOINDEX_HEADER);
  expect(res.headers.get("Cache-Control")).toBe(ADMIN_NO_STORE_HEADER);
  expect(res.headers.get("Content-Security-Policy")).toBe(ADMIN_API_CSP);
}

beforeEach(() => {
  mocks.auth = null;
  mocks.getHandler.mockReset();
  mocks.postHandler.mockReset();
});

describe("/api/auth/[...all] route handler", () => {
  it("returns 503 with admin headers for GET and POST when admin auth is unconfigured", async () => {
    const getRes = await GET(new Request("http://localhost:4322/api/auth/ok"));
    expect(getRes.status).toBe(503);
    expectAdminHeaders(getRes);
    expect(await getRes.json()).toEqual({
      error: "Admin authentication is not configured.",
    });

    const postRes = await POST(
      new Request("http://localhost:4322/api/auth/sign-in/email", {
        method: "POST",
      })
    );
    expect(postRes.status).toBe(503);
    expectAdminHeaders(postRes);
    expect(await postRes.json()).toEqual({
      error: "Admin authentication is not configured.",
    });
  });

  it("delegates GET and POST requests to Better Auth and stamps admin headers", async () => {
    mocks.auth = {
      handler: vi.fn(),
    };
    mocks.getHandler.mockResolvedValue(
      new Response(JSON.stringify({ status: "ok" }), { status: 200 })
    );
    mocks.postHandler.mockResolvedValue(
      new Response(JSON.stringify({ token: "ok" }), { status: 200 })
    );

    const getRes = await GET(new Request("http://localhost:4322/api/auth/ok"));
    expect(getRes.status).toBe(200);
    expectAdminHeaders(getRes);
    expect(mocks.getHandler).toHaveBeenCalledTimes(1);

    const postRes = await POST(
      new Request("http://localhost:4322/api/auth/sign-in/email", {
        method: "POST",
      })
    );
    expect(postRes.status).toBe(200);
    expectAdminHeaders(postRes);
    expect(mocks.postHandler).toHaveBeenCalledTimes(1);
  });

  it("preserves redirect status and Location while stamping admin headers on immutable Response.redirect()", async () => {
    mocks.auth = {
      handler: vi.fn(),
    };
    mocks.getHandler.mockResolvedValue(
      Response.redirect("https://admin.tailtelier.com/orders", 302)
    );

    const res = await GET(
      new Request("http://localhost:4322/api/auth/callback/google")
    );
    expect(res.status).toBe(302);
    expect(res.headers.get("location")).toBe(
      "https://admin.tailtelier.com/orders"
    );
    expectAdminHeaders(res);
  });
});
