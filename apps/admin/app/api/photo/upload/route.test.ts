import { describe, it, expect, vi, beforeEach } from "vitest";
import type { HandleUploadOptions } from "@vercel/blob/client";

type TokenOptions = Awaited<
  ReturnType<HandleUploadOptions["onBeforeGenerateToken"]>
>;

const mocks = vi.hoisted(() => ({
  env: {
    ADMIN_PASSWORD: "super-secret-studio" as string | undefined,
  },
  isBlobConfigured: vi.fn<() => boolean>(),
  handleUpload: vi.fn<(options: HandleUploadOptions) => Promise<unknown>>(),
}));

vi.mock("@/lib/env", () => ({ env: mocks.env }));
vi.mock("@tailtelier/shared/storage", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("@tailtelier/shared/storage")>();
  return {
    ...actual,
    isBlobConfigured: mocks.isBlobConfigured,
  };
});
vi.mock("@vercel/blob/client", () => ({
  handleUpload: mocks.handleUpload,
}));

import { ALLOWED_PHOTO_TYPES, MAX_PHOTO_BYTES } from "@tailtelier/shared/storage";
import {
  ADMIN_COOKIE,
  ADMIN_SESSION_TTL_MS,
  createAdminSession,
} from "@/lib/auth";
import {
  ADMIN_NOINDEX_HEADER,
  ADMIN_NO_STORE_HEADER,
} from "@/lib/security-headers";
import { POST } from "@/app/api/photo/upload/route";

const PASSWORD = "super-secret-studio";
const FIVE_MINUTES_MS = 5 * 60 * 1000;

let capturedTokenOptions: TokenOptions | undefined;

function expectAdminHeaders(res: Response) {
  expect(res.headers.get("X-Robots-Tag")).toBe(ADMIN_NOINDEX_HEADER);
  expect(res.headers.get("Cache-Control")).toBe(ADMIN_NO_STORE_HEADER);
}

function generateTokenBody(pathname: string) {
  return {
    type: "blob.generate-client-token" as const,
    payload: {
      pathname,
      clientPayload: null,
      multipart: false,
    },
  };
}

function uploadCompletedBody() {
  return {
    type: "blob.upload-completed" as const,
    payload: {
      blob: {
        url: "https://store.public.blob.vercel-storage.com/conversation-photos/proof-abc123.png",
        downloadUrl:
          "https://store.public.blob.vercel-storage.com/conversation-photos/proof-abc123.png?download=1",
        pathname: "conversation-photos/proof-abc123.png",
        contentType: "image/png",
        contentDisposition: 'inline; filename="proof-abc123.png"',
      },
      tokenPayload: null,
    },
  };
}

function makeRequest(
  body: string | Record<string, unknown>,
  cookieHeader?: string
): Request {
  const headers = new Headers({ "content-type": "application/json" });
  if (cookieHeader !== undefined) {
    headers.set("cookie", cookieHeader);
  }
  return new Request("http://localhost:4322/api/photo/upload", {
    method: "POST",
    headers,
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

beforeEach(() => {
  mocks.env.ADMIN_PASSWORD = PASSWORD;
  mocks.isBlobConfigured.mockReset();
  mocks.isBlobConfigured.mockReturnValue(true);
  mocks.handleUpload.mockReset();
  capturedTokenOptions = undefined;

  mocks.handleUpload.mockImplementation(async (options: HandleUploadOptions) => {
    if (options.body.type === "blob.generate-client-token") {
      capturedTokenOptions = await options.onBeforeGenerateToken(
        options.body.payload.pathname,
        options.body.payload.clientPayload,
        options.body.payload.multipart
      );
      return {
        type: "blob.generate-client-token",
        clientToken: "vercel_blob_client_test_token",
      };
    }
    return {
      type: "blob.upload-completed",
      response: "ok",
    };
  });
});

describe("POST /api/photo/upload", () => {
  it("returns 503 when Blob storage is not configured", async () => {
    mocks.isBlobConfigured.mockReturnValue(false);
    const res = await POST(
      makeRequest(generateTokenBody("conversation-photos/proof.png"))
    );

    expect(res.status).toBe(503);
    expectAdminHeaders(res);
    expect(await res.json()).toEqual({
      error: "Photo storage is not configured.",
    });
    expect(mocks.handleUpload).not.toHaveBeenCalled();
  });

  it.each(["{not valid json", "", "null", "[]", '"string"'])(
    "returns 400 on malformed or non-object JSON body (%s)",
    async (rawBody) => {
      const token = await createAdminSession(PASSWORD, Date.now());
      const res = await POST(
        makeRequest(rawBody, `${ADMIN_COOKIE}=${token}`)
      );

      expect(res.status).toBe(400);
      expectAdminHeaders(res);
      expect(await res.json()).toEqual({ error: "Invalid request body." });
      expect(mocks.handleUpload).not.toHaveBeenCalled();
    }
  );

  it("returns 401 when no Cookie header is present", async () => {
    const res = await POST(
      makeRequest(generateTokenBody("conversation-photos/proof.png"))
    );

    expect(res.status).toBe(401);
    expectAdminHeaders(res);
    expect(await res.json()).toEqual({ error: "Admin sign-in required." });
    expect(capturedTokenOptions).toBeUndefined();
  });

  it("returns 401 when admin_session cookie is missing from Cookie header", async () => {
    const res = await POST(
      makeRequest(
        generateTokenBody("conversation-photos/proof.png"),
        "other=123; theme=warm"
      )
    );

    expect(res.status).toBe(401);
    expect(await res.json()).toEqual({ error: "Admin sign-in required." });
  });

  it("returns 401 when admin_session cookie has malformed URI encoding", async () => {
    const res = await POST(
      makeRequest(
        generateTokenBody("conversation-photos/proof.png"),
        `${ADMIN_COOKIE}=%ZZ`
      )
    );

    expect(res.status).toBe(401);
    expect(await res.json()).toEqual({ error: "Admin sign-in required." });
  });

  it("returns 401 when admin_session cookie is expired", async () => {
    const expired = await createAdminSession(
      PASSWORD,
      Date.now() - ADMIN_SESSION_TTL_MS - 1_000
    );
    const res = await POST(
      makeRequest(
        generateTokenBody("conversation-photos/proof.png"),
        `${ADMIN_COOKIE}=${expired}`
      )
    );

    expect(res.status).toBe(401);
    expect(await res.json()).toEqual({ error: "Admin sign-in required." });
  });

  it("returns 401 when admin_session signature is tampered", async () => {
    const valid = await createAdminSession(PASSWORD, Date.now());
    const [exp] = valid.split(".");
    const res = await POST(
      makeRequest(
        generateTokenBody("conversation-photos/proof.png"),
        `${ADMIN_COOKIE}=${exp}.tampered-signature`
      )
    );

    expect(res.status).toBe(401);
    expect(await res.json()).toEqual({ error: "Admin sign-in required." });
  });

  it("returns 401 when admin_session was signed with the wrong password", async () => {
    const wrong = await createAdminSession("different-password", Date.now());
    const res = await POST(
      makeRequest(
        generateTokenBody("conversation-photos/proof.png"),
        `${ADMIN_COOKIE}=${wrong}`
      )
    );

    expect(res.status).toBe(401);
    expect(await res.json()).toEqual({ error: "Admin sign-in required." });
  });

  it("returns 401 when ADMIN_PASSWORD is unset", async () => {
    const token = await createAdminSession(PASSWORD, Date.now());
    mocks.env.ADMIN_PASSWORD = undefined;

    const res = await POST(
      makeRequest(
        generateTokenBody("conversation-photos/proof.png"),
        `${ADMIN_COOKIE}=${token}`
      )
    );

    expect(res.status).toBe(401);
    expect(await res.json()).toEqual({ error: "Admin sign-in required." });
  });

  it("returns 400 (not 401) for non-auth errors even if message matches", async () => {
    mocks.handleUpload.mockRejectedValueOnce(
      new Error("Admin sign-in required.")
    );
    const token = await createAdminSession(PASSWORD, Date.now());
    const res = await POST(
      makeRequest(
        generateTokenBody("conversation-photos/proof.png"),
        `${ADMIN_COOKIE}=${token}`
      )
    );

    expect(res.status).toBe(400);
    expectAdminHeaders(res);
    expect(await res.json()).toEqual({ error: "Admin sign-in required." });
  });

  it.each([
    "pet-photos/a.jpg",
    "conversation-photos/sub/a.jpg",
    "conversation-photos/..",
    "conversation-photos/.",
    "robots.txt",
    "/conversation-photos/a.jpg",
    "conversation-photos/",
  ])(
    "returns 400 for disallowed upload pathname (%s)",
    async (pathname) => {
      const token = await createAdminSession(PASSWORD, Date.now());
      const res = await POST(
        makeRequest(generateTokenBody(pathname), `${ADMIN_COOKIE}=${token}`)
      );

      expect(res.status).toBe(400);
      expectAdminHeaders(res);
      expect(await res.json()).toEqual({ error: "Invalid upload pathname." });
      expect(capturedTokenOptions).toBeUndefined();
    }
  );

  it("mints a strictly constrained token for a valid admin session and pathname", async () => {
    const token = await createAdminSession(PASSWORD, Date.now());
    const before = Date.now();
    const res = await POST(
      makeRequest(
        generateTokenBody("conversation-photos/proof.png"),
        `${ADMIN_COOKIE}=${token}`
      )
    );
    const after = Date.now();

    expect(res.status).toBe(200);
    expectAdminHeaders(res);
    expect(await res.json()).toEqual({
      type: "blob.generate-client-token",
      clientToken: "vercel_blob_client_test_token",
    });

    expect(capturedTokenOptions).toBeDefined();
    expect(capturedTokenOptions?.allowedContentTypes).toEqual([
      ...ALLOWED_PHOTO_TYPES,
    ]);
    expect(capturedTokenOptions?.maximumSizeInBytes).toBe(MAX_PHOTO_BYTES);
    expect(capturedTokenOptions?.addRandomSuffix).toBe(true);
    expect(capturedTokenOptions?.allowOverwrite).toBe(false);
    expect(capturedTokenOptions?.validUntil).toBeGreaterThanOrEqual(
      before + FIVE_MINUTES_MS
    );
    expect(capturedTokenOptions?.validUntil).toBeLessThanOrEqual(
      after + FIVE_MINUTES_MS
    );
  });

  it("allows blob.upload-completed webhook callbacks without an admin cookie", async () => {
    const res = await POST(makeRequest(uploadCompletedBody()));

    expect(res.status).toBe(200);
    expectAdminHeaders(res);
    expect(await res.json()).toEqual({
      type: "blob.upload-completed",
      response: "ok",
    });
    expect(mocks.handleUpload).toHaveBeenCalledTimes(1);
    expect(capturedTokenOptions).toBeUndefined();
  });
});
