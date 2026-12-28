import { describe, expect, it } from "vitest";
import { checkPreviewDatabase, neonEndpointId } from "./preview-guard";

const url = (host: string) => `postgresql://user:pass@${host}/neondb`;
const POOLED = url("ep-long-math-a6kp26wo-pooler.us-west-2.aws.neon.tech");
const OTHER = url("ep-blue-art-a6ghypcp-pooler.us-west-2.aws.neon.tech");

describe("neonEndpointId", () => {
  it("reads the same id from pooled and direct hosts", () => {
    expect(neonEndpointId(POOLED)).toBe("ep-long-math-a6kp26wo");
    expect(
      neonEndpointId(url("ep-long-math-a6kp26wo.us-west-2.aws.neon.tech"))
    ).toBe("ep-long-math-a6kp26wo");
  });

  it("returns null for anything that isn't a Neon host", () => {
    expect(neonEndpointId(url("localhost:5432"))).toBeNull();
    expect(neonEndpointId("not a url")).toBeNull();
  });
});

describe("checkPreviewDatabase", () => {
  const PREVIEW_DATABASE_ENDPOINT_ID = "ep-long-math-a6kp26wo";

  it.each(["production", "development", undefined])(
    "never interferes outside Previews (%s)",
    (VERCEL_ENV) => {
      expect(checkPreviewDatabase({ VERCEL_ENV, DATABASE_URL: OTHER })).toBe("ok");
    }
  );

  it("accepts the Preview's own branch and rejects any other", () => {
    const base = { VERCEL_ENV: "preview", PREVIEW_DATABASE_ENDPOINT_ID };
    expect(checkPreviewDatabase({ ...base, DATABASE_URL: POOLED })).toBe("ok");
    expect(checkPreviewDatabase({ ...base, DATABASE_URL: OTHER })).toBe(
      "mismatch"
    );
  });

  it("reports a Preview with no expected endpoint as unverified", () => {
    expect(
      checkPreviewDatabase({ VERCEL_ENV: "preview", DATABASE_URL: POOLED })
    ).toBe("unverified");
  });

  it("allows a Preview with no database at all", () => {
    expect(checkPreviewDatabase({ VERCEL_ENV: "preview" })).toBe("ok");
  });
});
