// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";
import { getPayloadFromClientToken } from "@vercel/blob/client";

// A syntactically valid (fake) read-write token: the SDK parses the store id
// out of it and signs client tokens with it, but never calls the network here.
const RW_TOKEN = "vercel_blob_rw_teststore123_fakesecret";

vi.mock("@/lib/env", () => ({ env: { BLOB_READ_WRITE_TOKEN: RW_TOKEN } }));

function tokenRequest() {
  return new Request("https://example.test/api/photo/upload", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      type: "blob.generate-client-token",
      payload: { pathname: "pet-photos/buddy.png", clientPayload: null, multipart: false },
    }),
  });
}

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("POST /api/photo/upload", () => {
  it("mints a client token with no upload-completed callback on a protected preview", async () => {
    // Exactly the env a Vercel preview deployment has: with a callback
    // registered, the SDK would point Blob's webhook at the branch URL, which
    // Deployment Protection rejects with a 401.
    vi.stubEnv("BLOB_READ_WRITE_TOKEN", RW_TOKEN);
    vi.stubEnv("VERCEL", "1");
    vi.stubEnv("VERCEL_ENV", "preview");
    vi.stubEnv("VERCEL_BRANCH_URL", "tailtelier-git-feature-team.vercel.app");
    vi.stubEnv("VERCEL_URL", "tailtelier-abc123-team.vercel.app");

    const { POST } = await import("./route");
    const res = await POST(tokenRequest());
    expect(res.status).toBe(200);

    const { clientToken } = (await res.json()) as { clientToken: string };
    const payload = getPayloadFromClientToken(clientToken);
    expect(payload.pathname).toBe("pet-photos/buddy.png");
    expect(payload.addRandomSuffix).toBe(true);
    expect(payload).not.toHaveProperty("onUploadCompleted");
  });
});
