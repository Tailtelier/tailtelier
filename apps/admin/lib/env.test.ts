import { describe, it, expect } from "vitest";
import { parseEnv } from "@/lib/env";

describe("parseEnv (admin)", () => {
  it("accepts a valid admin configuration", () => {
    const env = parseEnv({
      ADMIN_PASSWORD: "long-enough-secret",
      STRIPE_SECRET_KEY: "rk_live_refunds_only",
      NEXT_PUBLIC_SITE_URL: "https://tailtelier.com",
      DATABASE_URL: "postgresql://user:pass@host/db",
      RESEND_API_KEY: "re_123",
      EMAIL_FROM: "Tailtelier <orders@tailtelier.com>",
      BLOB_READ_WRITE_TOKEN: "vercel_blob_rw_abc123",
    });
    expect(env.ADMIN_PASSWORD).toBe("long-enough-secret");
    expect(env.STRIPE_SECRET_KEY).toBe("rk_live_refunds_only");
  });

  it("leaves ADMIN_PASSWORD unset when absent (admin portal disabled)", () => {
    expect(parseEnv({}).ADMIN_PASSWORD).toBeUndefined();
  });

  it("rejects a too-short ADMIN_PASSWORD with a descriptive message", () => {
    expect(() => parseEnv({ ADMIN_PASSWORD: "short" })).toThrow(
      "ADMIN_PASSWORD must be at least 8 characters"
    );
  });

  it("ignores storefront-only vars like STRIPE_WEBHOOK_SECRET", () => {
    const env = parseEnv({ STRIPE_WEBHOOK_SECRET: "not_a_whsec" }) as Record<
      string,
      unknown
    >;
    expect(env.STRIPE_WEBHOOK_SECRET).toBeUndefined();
  });
});
