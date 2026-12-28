import { describe, it, expect } from "vitest";
import {
  isAdminAuthConfigured,
  isAdminEmailConfigured,
  isGoogleOAuthConfigured,
  parseEnv,
} from "@/lib/env";

const VALID_SECRET = "a1b2c3d4e5f6g7h8i9j0k1l2m3n4o5p6";

describe("parseEnv (admin)", () => {
  it("accepts a full valid admin configuration", () => {
    const env = parseEnv({
      BETTER_AUTH_SECRET: VALID_SECRET,
      BETTER_AUTH_URL: "https://admin.tailtelier.com",
      ADMIN_ALLOWED_EMAILS:
        " Founder@Tailtelier.com , studio@tailtelier.com, founder@tailtelier.com ",
      GOOGLE_CLIENT_ID: "google-client-id.apps.googleusercontent.com",
      GOOGLE_CLIENT_SECRET: "google-client-secret",
      STRIPE_SECRET_KEY: "rk_live_refunds_only",
      NEXT_PUBLIC_SITE_URL: "https://tailtelier.com",
      DATABASE_URL: "postgresql://user:pass@host/db",
      RESEND_API_KEY: "re_123",
      EMAIL_FROM: "Tailtelier <orders@tailtelier.com>",
      BLOB_READ_WRITE_TOKEN: "vercel_blob_rw_abc123",
      NODE_ENV: "production",
    });

    expect(env.BETTER_AUTH_SECRET).toBe(VALID_SECRET);
    expect(env.BETTER_AUTH_URL).toBe("https://admin.tailtelier.com");
    expect(env.ADMIN_ALLOWED_EMAILS).toEqual([
      "founder@tailtelier.com",
      "studio@tailtelier.com",
    ]);
    expect(env.GOOGLE_CLIENT_ID).toBe(
      "google-client-id.apps.googleusercontent.com"
    );
    expect(env.GOOGLE_CLIENT_SECRET).toBe("google-client-secret");
    expect(env.STRIPE_SECRET_KEY).toBe("rk_live_refunds_only");
    expect(isAdminAuthConfigured(env)).toBe(true);
    expect(isGoogleOAuthConfigured(env)).toBe(true);
    expect(isAdminEmailConfigured(env)).toBe(true);
  });

  it("degrades gracefully when auth vars are absent", () => {
    const env = parseEnv({});
    expect(env.BETTER_AUTH_SECRET).toBeUndefined();
    expect(env.BETTER_AUTH_URL).toBeUndefined();
    expect(env.ADMIN_ALLOWED_EMAILS).toEqual([]);
    expect(env.GOOGLE_CLIENT_ID).toBeUndefined();
    expect(env.GOOGLE_CLIENT_SECRET).toBeUndefined();
    expect(isAdminAuthConfigured(env)).toBe(false);
    expect(isGoogleOAuthConfigured(env)).toBe(false);
    expect(isAdminEmailConfigured(env)).toBe(false);
  });

  it("treats blank strings as unset", () => {
    const env = parseEnv({
      BETTER_AUTH_SECRET: "   ",
      BETTER_AUTH_URL: "",
      ADMIN_ALLOWED_EMAILS: " ,  , ",
      GOOGLE_CLIENT_ID: "",
      GOOGLE_CLIENT_SECRET: "  ",
    });
    expect(env.BETTER_AUTH_SECRET).toBeUndefined();
    expect(env.BETTER_AUTH_URL).toBeUndefined();
    expect(env.ADMIN_ALLOWED_EMAILS).toEqual([]);
    expect(isAdminAuthConfigured(env)).toBe(false);
  });

  it("rejects a too-short BETTER_AUTH_SECRET with a descriptive message", () => {
    expect(() => parseEnv({ BETTER_AUTH_SECRET: "too-short" })).toThrow(
      "BETTER_AUTH_SECRET must be at least 32 characters"
    );
  });

  it("rejects an invalid BETTER_AUTH_URL", () => {
    expect(() => parseEnv({ BETTER_AUTH_URL: "not-a-url" })).toThrow(
      "BETTER_AUTH_URL must be a valid URL"
    );
  });

  it("rejects malformed emails in ADMIN_ALLOWED_EMAILS", () => {
    expect(() =>
      parseEnv({
        ADMIN_ALLOWED_EMAILS: "founder@tailtelier.com, not-an-email",
      })
    ).toThrow('ADMIN_ALLOWED_EMAILS contains an invalid email address: "not-an-email"');
  });

  it("requires GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET to be set together", () => {
    expect(() => parseEnv({ GOOGLE_CLIENT_ID: "only-id" })).toThrow(
      "GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET must both be set to enable Google OAuth"
    );
    expect(() => parseEnv({ GOOGLE_CLIENT_SECRET: "only-secret" })).toThrow(
      "GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET must both be set to enable Google OAuth"
    );
  });

  it("requires both DATABASE_URL and BETTER_AUTH_SECRET for isAdminAuthConfigured", () => {
    expect(
      isAdminAuthConfigured(
        parseEnv({ DATABASE_URL: "postgresql://user:pass@host/db" })
      )
    ).toBe(false);
    expect(
      isAdminAuthConfigured(parseEnv({ BETTER_AUTH_SECRET: VALID_SECRET }))
    ).toBe(false);
    expect(
      isAdminAuthConfigured(
        parseEnv({
          DATABASE_URL: "postgresql://user:pass@host/db",
          BETTER_AUTH_SECRET: VALID_SECRET,
        })
      )
    ).toBe(true);
  });

  it("ignores storefront-only vars like STRIPE_WEBHOOK_SECRET and ORDER_ACCESS_SECRET", () => {
    const env = parseEnv({
      STRIPE_WEBHOOK_SECRET: "not_a_whsec",
      ORDER_ACCESS_SECRET: "short",
    }) as Record<string, unknown>;
    expect(env.STRIPE_WEBHOOK_SECRET).toBeUndefined();
    expect(env.ORDER_ACCESS_SECRET).toBeUndefined();
  });
});
