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

import { GET, POST } from "@/app/api/auth/[...all]/route";

beforeEach(() => {
  mocks.auth = null;
  mocks.getHandler.mockReset();
  mocks.postHandler.mockReset();
});

describe("/api/auth/[...all] route handler", () => {
  it("returns 503 for GET and POST when admin auth is unconfigured", async () => {
    const getRes = await GET(new Request("http://localhost:4322/api/auth/ok"));
    expect(getRes.status).toBe(503);
    expect(await getRes.json()).toEqual({
      error: "Admin authentication is not configured.",
    });

    const postRes = await POST(
      new Request("http://localhost:4322/api/auth/sign-in/email", {
        method: "POST",
      })
    );
    expect(postRes.status).toBe(503);
    expect(await postRes.json()).toEqual({
      error: "Admin authentication is not configured.",
    });
  });

  it("delegates GET and POST requests to Better Auth when configured", async () => {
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
    expect(mocks.getHandler).toHaveBeenCalledTimes(1);

    const postRes = await POST(
      new Request("http://localhost:4322/api/auth/sign-in/email", {
        method: "POST",
      })
    );
    expect(postRes.status).toBe(200);
    expect(mocks.postHandler).toHaveBeenCalledTimes(1);
  });
});
