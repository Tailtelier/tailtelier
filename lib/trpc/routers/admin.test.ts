import { describe, it, expect } from "vitest";
import { trackingUrlSchema } from "@/lib/trpc/routers/admin";

describe("trackingUrlSchema", () => {
  it.each([
    "https://carrier.example/track/123",
    "http://track.example.com/abc",
    "https://www.ups.com/track?tracknum=1Z999",
  ])("accepts a valid tracking URL (%s)", (url) => {
    expect(trackingUrlSchema.safeParse(url).success).toBe(true);
  });

  it.each(["", "   ", "not a url", "track/123", "ftp:", "javascript:alert(1)"])(
    "rejects a malformed tracking URL (%s)",
    (url) => {
      expect(trackingUrlSchema.safeParse(url).success).toBe(false);
    }
  );

  it("is nullable for clearing a link via setTracking", () => {
    expect(trackingUrlSchema.nullable().safeParse(null).success).toBe(true);
  });

  it("is optional for the shipped transition", () => {
    expect(trackingUrlSchema.optional().safeParse(undefined).success).toBe(true);
  });
});
