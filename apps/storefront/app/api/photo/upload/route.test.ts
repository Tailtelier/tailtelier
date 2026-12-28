import { beforeEach, describe, expect, it, vi } from "vitest";
import type {
  HandleUploadBody,
  HandleUploadOptions,
} from "@vercel/blob/client";
import type { checkBotId } from "botid/server";
import {
  ALLOWED_PHOTO_TYPES,
  MAX_PHOTO_BYTES,
} from "@tailtelier/shared/storage";

type BotIdResult = Awaited<ReturnType<typeof checkBotId>>;
type TokenConfig = Awaited<
  ReturnType<HandleUploadOptions["onBeforeGenerateToken"]>
>;

const mocks = vi.hoisted(() => ({
  isBlobConfigured: vi.fn<() => boolean>(),
  checkBotId: vi.fn<typeof checkBotId>(),
  handleUpload: vi.fn<
    (options: HandleUploadOptions) => Promise<
      | { type: "blob.generate-client-token"; clientToken: string }
      | { type: "blob.upload-completed"; response: "ok" }
    >
  >(),
  mintToken: vi.fn<(config: TokenConfig) => string>(),
}));

vi.mock("@tailtelier/shared/storage", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("@tailtelier/shared/storage")>();
  return {
    ...actual,
    isBlobConfigured: mocks.isBlobConfigured,
  };
});

vi.mock("botid/server", () => ({
  checkBotId: mocks.checkBotId,
}));

vi.mock("@vercel/blob/client", () => ({
  handleUpload: mocks.handleUpload,
}));

import { POST } from "@/app/api/photo/upload/route";

const FIVE_MINUTES_MS = 5 * 60 * 1000;

const HUMAN_VERDICT: BotIdResult = {
  isBot: false,
  isHuman: true,
  isVerifiedBot: false,
  verifiedBotName: undefined,
  verifiedBotCategory: undefined,
  bypassed: false,
  classificationReason: undefined,
  classificationCategory: undefined,
};

const BOT_VERDICT: BotIdResult = {
  isBot: true,
  isHuman: false,
  isVerifiedBot: false,
  verifiedBotName: undefined,
  verifiedBotCategory: undefined,
  bypassed: false,
  classificationReason: undefined,
  classificationCategory: undefined,
};

function makeTokenRequest(pathname: string): Request {
  const body: HandleUploadBody = {
    type: "blob.generate-client-token",
    payload: {
      pathname,
      multipart: false,
      clientPayload: null,
    },
  };
  return new Request("https://tailtelier.com/api/photo/upload", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}

describe("POST /api/photo/upload", () => {
  let capturedTokenConfig: TokenConfig | undefined;

  beforeEach(() => {
    vi.clearAllMocks();
    capturedTokenConfig = undefined;

    mocks.isBlobConfigured.mockReturnValue(true);
    mocks.checkBotId.mockResolvedValue(HUMAN_VERDICT);
    mocks.mintToken.mockReturnValue("vercel_blob_client_test_token");

    // Mirror @vercel/blob/client's `handleUpload` dispatch: token-generation
    // requests invoke `onBeforeGenerateToken`, while upload-completed webhooks
    // do not.
    mocks.handleUpload.mockImplementation(async (options) => {
      if (options.body.type === "blob.generate-client-token") {
        const { pathname, clientPayload, multipart } = options.body.payload;
        capturedTokenConfig = await options.onBeforeGenerateToken(
          pathname,
          clientPayload,
          multipart
        );
        return {
          type: "blob.generate-client-token",
          clientToken: mocks.mintToken(capturedTokenConfig),
        };
      }

      return {
        type: "blob.upload-completed",
        response: "ok",
      };
    });
  });

  it("returns 503 without calling checkBotId when Blob storage is not configured", async () => {
    mocks.isBlobConfigured.mockReturnValue(false);

    const response = await POST(makeTokenRequest("pet-photos/buddy.jpg"));

    expect(response.status).toBe(503);
    expect(await response.json()).toEqual({
      error: "Photo storage is not configured.",
    });
    expect(mocks.checkBotId).not.toHaveBeenCalled();
    expect(mocks.handleUpload).not.toHaveBeenCalled();
  });

  it("returns 400 on malformed JSON bodies", async () => {
    const request = new Request("https://tailtelier.com/api/photo/upload", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: "{not-valid-json",
    });

    const response = await POST(request);

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({
      error: "Invalid request body.",
    });
    expect(mocks.checkBotId).not.toHaveBeenCalled();
    expect(mocks.handleUpload).not.toHaveBeenCalled();
  });

  it.each(["null", '"hello"', "123", "[]"])(
    "returns 400 on non-object JSON body (%s)",
    async (rawBody) => {
      const request = new Request("https://tailtelier.com/api/photo/upload", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: rawBody,
      });

      const response = await POST(request);

      expect(response.status).toBe(400);
      expect(await response.json()).toEqual({
        error: "Invalid request body.",
      });
      expect(mocks.checkBotId).not.toHaveBeenCalled();
      expect(mocks.handleUpload).not.toHaveBeenCalled();
    }
  );

  it("returns 403 when BotID flags the request as a bot", async () => {
    mocks.checkBotId.mockResolvedValue(BOT_VERDICT);

    const response = await POST(makeTokenRequest("pet-photos/buddy.jpg"));

    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({ error: "Access denied." });
    expect(mocks.checkBotId).toHaveBeenCalledTimes(1);
    expect(mocks.mintToken).not.toHaveBeenCalled();
  });

  it("fails closed with 400 and never mints a token when checkBotId throws", async () => {
    mocks.checkBotId.mockRejectedValue(
      new Error("VERCEL_OIDC_TOKEN is not set")
    );

    const response = await POST(makeTokenRequest("pet-photos/buddy.jpg"));
    const json = await response.json();

    expect(response.status).toBe(400);
    expect(json).toEqual({ error: "VERCEL_OIDC_TOKEN is not set" });
    expect(json).not.toHaveProperty("clientToken");
    expect(mocks.mintToken).not.toHaveBeenCalled();
  });

  it.each([
    "other/a.jpg",
    "pet-photos/sub/a.jpg",
    "pet-photos/..",
    "pet-photos/.",
    "conversation-photos/..",
    "conversation-photos/.",
    "robots.txt",
    "/pet-photos/a.jpg",
    "pet-photos/",
  ])(
    "rejects disallowed pathname %s with 400 for a human request",
    async (pathname) => {
      const response = await POST(makeTokenRequest(pathname));

      expect(response.status).toBe(400);
      expect(mocks.checkBotId).toHaveBeenCalledTimes(1);
      expect(mocks.mintToken).not.toHaveBeenCalled();
    }
  );

  it.each(["pet-photos/buddy.jpg", "conversation-photos/proof.png"])(
    "mints a constrained, 5-minute token for valid pathname %s",
    async (pathname) => {
      const before = Date.now();
      const response = await POST(makeTokenRequest(pathname));
      const after = Date.now();

      expect(response.status).toBe(200);
      expect(await response.json()).toEqual({
        type: "blob.generate-client-token",
        clientToken: "vercel_blob_client_test_token",
      });
      expect(mocks.checkBotId).toHaveBeenCalledTimes(1);
      expect(mocks.mintToken).toHaveBeenCalledTimes(1);

      expect(capturedTokenConfig).toBeDefined();
      expect(capturedTokenConfig?.allowedContentTypes).toEqual([
        ...ALLOWED_PHOTO_TYPES,
      ]);
      expect(capturedTokenConfig?.maximumSizeInBytes).toBe(MAX_PHOTO_BYTES);
      expect(capturedTokenConfig?.addRandomSuffix).toBe(true);
      expect(capturedTokenConfig?.allowOverwrite).toBe(false);
      expect(capturedTokenConfig?.validUntil).toBeGreaterThanOrEqual(
        before + FIVE_MINUTES_MS
      );
      expect(capturedTokenConfig?.validUntil).toBeLessThanOrEqual(
        after + FIVE_MINUTES_MS
      );
    }
  );

  it("allows blob.upload-completed callbacks without calling checkBotId", async () => {
    const body: HandleUploadBody = {
      type: "blob.upload-completed",
      payload: {
        blob: {
          url: "https://store.public.blob.vercel-storage.com/pet-photos/buddy-abc.jpg",
          downloadUrl:
            "https://store.public.blob.vercel-storage.com/pet-photos/buddy-abc.jpg?download=1",
          pathname: "pet-photos/buddy-abc.jpg",
          contentType: "image/jpeg",
          contentDisposition: 'inline; filename="buddy-abc.jpg"',
          etag: '"test-etag"',
        },
        tokenPayload: null,
      },
    };

    const request = new Request("https://tailtelier.com/api/photo/upload", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });

    const response = await POST(request);

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      type: "blob.upload-completed",
      response: "ok",
    });
    expect(mocks.handleUpload).toHaveBeenCalledTimes(1);
    expect(mocks.checkBotId).not.toHaveBeenCalled();
  });
});
