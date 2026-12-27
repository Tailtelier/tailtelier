import { describe, it, expect, vi, beforeEach } from "vitest";
import type { HandleUploadOptions } from "@vercel/blob/client";
import type { AdminSessionResult } from "@/lib/session";

type TokenOptions = Awaited<
  ReturnType<HandleUploadOptions["onBeforeGenerateToken"]>
>;

const mocks = vi.hoisted(() => ({
  requireAdminSession: vi.fn<() => Promise<AdminSessionResult>>(),
  isBlobConfigured: vi.fn<() => boolean>(),
  handleUpload: vi.fn<(options: HandleUploadOptions) => Promise<unknown>>(),
}));

vi.mock("@/lib/session", () => ({
  requireAdminSession: mocks.requireAdminSession,
}));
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

import {
  ALLOWED_PHOTO_TYPES,
  MAX_PHOTO_BYTES,
} from "@tailtelier/shared/storage";
import { ADMIN_API_CSP } from "@/lib/csp";
import {
  ADMIN_NOINDEX_HEADER,
  ADMIN_NO_STORE_HEADER,
} from "@/lib/security-headers";
import { POST } from "@/app/api/photo/upload/route";

const FIVE_MINUTES_MS = 5 * 60 * 1000;

let capturedTokenOptions: TokenOptions | undefined;

function expectAdminHeaders(res: Response) {
  expect(res.headers.get("X-Robots-Tag")).toBe(ADMIN_NOINDEX_HEADER);
  expect(res.headers.get("Cache-Control")).toBe(ADMIN_NO_STORE_HEADER);
  expect(res.headers.get("Content-Security-Policy")).toBe(ADMIN_API_CSP);
}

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

function makeRequest(body: string | Record<string, unknown>): Request {
  return new Request("http://localhost:4322/api/photo/upload", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

beforeEach(() => {
  mocks.requireAdminSession.mockReset();
  mocks.requireAdminSession.mockResolvedValue(AUTHENTICATED_SESSION);
  mocks.isBlobConfigured.mockReset();
  mocks.isBlobConfigured.mockReturnValue(true);
  mocks.handleUpload.mockReset();
  capturedTokenOptions = undefined;

  mocks.handleUpload.mockImplementation(
    async (options: HandleUploadOptions) => {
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
    }
  );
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
      const res = await POST(makeRequest(rawBody));

      expect(res.status).toBe(400);
      expectAdminHeaders(res);
      expect(await res.json()).toEqual({ error: "Invalid request body." });
      expect(mocks.handleUpload).not.toHaveBeenCalled();
    }
  );

  it("returns 503 when admin authentication is unconfigured", async () => {
    mocks.requireAdminSession.mockResolvedValue({ status: "unconfigured" });
    const res = await POST(
      makeRequest(generateTokenBody("conversation-photos/proof.png"))
    );

    expect(res.status).toBe(503);
    expectAdminHeaders(res);
    expect(await res.json()).toEqual({
      error: "Admin authentication is not configured.",
    });
    expect(capturedTokenOptions).toBeUndefined();
  });

  it("returns 401 when no valid or unrevoked admin session exists", async () => {
    mocks.requireAdminSession.mockResolvedValue({ status: "unauthenticated" });
    const res = await POST(
      makeRequest(generateTokenBody("conversation-photos/proof.png"))
    );

    expect(res.status).toBe(401);
    expectAdminHeaders(res);
    expect(await res.json()).toEqual({ error: "Admin sign-in required." });
    expect(capturedTokenOptions).toBeUndefined();
  });

  it("returns 403 ('MFA enrollment required.') when session has not completed MFA", async () => {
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

    const res = await POST(
      makeRequest(generateTokenBody("conversation-photos/proof.png"))
    );

    expect(res.status).toBe(403);
    expectAdminHeaders(res);
    expect(await res.json()).toEqual({ error: "MFA enrollment required." });
    expect(capturedTokenOptions).toBeUndefined();
  });

  it("returns 403 when user email is no longer on ADMIN_ALLOWED_EMAILS", async () => {
    mocks.requireAdminSession.mockResolvedValue({
      status: "forbidden",
      email: "revoked@tailtelier.com",
    });

    const res = await POST(
      makeRequest(generateTokenBody("conversation-photos/proof.png"))
    );

    expect(res.status).toBe(403);
    expectAdminHeaders(res);
    expect(await res.json()).toEqual({
      error: "Admin access is not authorized for this account.",
    });
    expect(capturedTokenOptions).toBeUndefined();
  });

  it("returns 400 (not 401) for non-auth errors even if message matches", async () => {
    mocks.handleUpload.mockRejectedValueOnce(
      new Error("Admin sign-in required.")
    );
    const res = await POST(
      makeRequest(generateTokenBody("conversation-photos/proof.png"))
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
      const res = await POST(makeRequest(generateTokenBody(pathname)));

      expect(res.status).toBe(400);
      expectAdminHeaders(res);
      expect(await res.json()).toEqual({ error: "Invalid upload pathname." });
      expect(capturedTokenOptions).toBeUndefined();
    }
  );

  it("mints a strictly constrained token for an MFA-authenticated admin session and pathname", async () => {
    const before = Date.now();
    const res = await POST(
      makeRequest(generateTokenBody("conversation-photos/proof.png"))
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

  it("allows blob.upload-completed webhook callbacks without an admin session", async () => {
    mocks.requireAdminSession.mockResolvedValue({ status: "unauthenticated" });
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
