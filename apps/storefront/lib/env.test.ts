import { describe, it, expect } from "vitest";
import { parseEnv } from "@/lib/env";

const VALID_ORDER_SECRET = "a1b2c3d4e5f6g7h8i9j0k1l2m3n4o5p6";

describe("parseEnv (storefront)", () => {
  it("accepts a fully-populated, valid configuration", () => {
    const env = parseEnv({
      STRIPE_SECRET_KEY: "sk_test_123",
      STRIPE_WEBHOOK_SECRET: "whsec_123",
      ORDER_ACCESS_SECRET: VALID_ORDER_SECRET,
      NEXT_PUBLIC_SITE_URL: "https://tailtelier.com",
      DATABASE_URL: "postgres://user:pass@host/db",
      RESEND_API_KEY: "re_123",
      EMAIL_FROM: "Tailtelier <orders@tailtelier.com>",
      NODE_ENV: "production",
      VERCEL_BRANCH_URL: "tailtelier-git-main-tailtelier.vercel.app",
      VERCEL_URL: "tailtelier-abc123-tailtelier.vercel.app",
    });
    expect(env.STRIPE_SECRET_KEY).toBe("sk_test_123");
    expect(env.ORDER_ACCESS_SECRET).toBe(VALID_ORDER_SECRET);
    expect(env.DATABASE_URL).toBe("postgres://user:pass@host/db");
    expect(env.NODE_ENV).toBe("production");
    expect(env.VERCEL_BRANCH_URL).toBe(
      "tailtelier-git-main-tailtelier.vercel.app"
    );
    expect(env.VERCEL_URL).toBe("tailtelier-abc123-tailtelier.vercel.app");
  });

  it("accepts Stripe restricted keys (rk_*) as well as secret keys (sk_*)", () => {
    const env = parseEnv({ STRIPE_SECRET_KEY: "rk_live_123" });
    expect(env.STRIPE_SECRET_KEY).toBe("rk_live_123");
  });

  it("treats every var as optional (an empty source is valid)", () => {
    const env = parseEnv({});
    expect(env.STRIPE_SECRET_KEY).toBeUndefined();
    expect(env.ORDER_ACCESS_SECRET).toBeUndefined();
    expect(env.NEXT_PUBLIC_SITE_URL).toBeUndefined();
  });

  it("treats empty / whitespace-only strings as unset", () => {
    const env = parseEnv({
      STRIPE_SECRET_KEY: "",
      ORDER_ACCESS_SECRET: "   ",
      RESEND_API_KEY: "   ",
    });
    expect(env.STRIPE_SECRET_KEY).toBeUndefined();
    expect(env.ORDER_ACCESS_SECRET).toBeUndefined();
    expect(env.RESEND_API_KEY).toBeUndefined();
  });

  it("accepts the postgresql:// scheme as well as postgres://", () => {
    const env = parseEnv({ DATABASE_URL: "postgresql://user@host/db" });
    expect(env.DATABASE_URL).toBe("postgresql://user@host/db");
  });

  it("ignores admin-only vars like BETTER_AUTH_SECRET and ADMIN_ALLOWED_EMAILS", () => {
    const env = parseEnv({
      BETTER_AUTH_SECRET: "short",
      ADMIN_ALLOWED_EMAILS: "not-an-email",
    }) as Record<string, unknown>;
    expect(env.BETTER_AUTH_SECRET).toBeUndefined();
    expect(env.ADMIN_ALLOWED_EMAILS).toBeUndefined();
  });

  it("accepts a well-formed BLOB_READ_WRITE_TOKEN and leaves it unset when absent", () => {
    expect(
      parseEnv({ BLOB_READ_WRITE_TOKEN: "vercel_blob_rw_abc123" })
        .BLOB_READ_WRITE_TOKEN
    ).toBe("vercel_blob_rw_abc123");
    expect(parseEnv({}).BLOB_READ_WRITE_TOKEN).toBeUndefined();
  });

  it.each([
    ["STRIPE_SECRET_KEY", "pk_live_oops", "STRIPE_SECRET_KEY must start with 'sk_'"],
    ["STRIPE_WEBHOOK_SECRET", "nope", "STRIPE_WEBHOOK_SECRET must start with 'whsec_'"],
    ["ORDER_ACCESS_SECRET", "too-short", "ORDER_ACCESS_SECRET must be at least 32 characters"],
    ["RESEND_API_KEY", "abc", "RESEND_API_KEY must start with 're_'"],
    ["DATABASE_URL", "mysql://host/db", "DATABASE_URL must be a Postgres connection string"],
    ["NEXT_PUBLIC_SITE_URL", "not a url", "NEXT_PUBLIC_SITE_URL must be a valid URL"],
    ["BLOB_READ_WRITE_TOKEN", "nope", "BLOB_READ_WRITE_TOKEN must start with 'vercel_blob_rw_'"],
  ])("rejects a malformed %s with a descriptive message", (key, value, message) => {
    expect(() => parseEnv({ [key]: value })).toThrow(message);
  });

  it("aggregates multiple issues into one error", () => {
    let caught: Error | undefined;
    try {
      parseEnv({ STRIPE_SECRET_KEY: "bad", RESEND_API_KEY: "bad" });
    } catch (err) {
      caught = err as Error;
    }
    expect(caught).toBeDefined();
    expect(caught?.message).toContain("STRIPE_SECRET_KEY");
    expect(caught?.message).toContain("RESEND_API_KEY");
  });
});
