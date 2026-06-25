import { describe, it, expect } from "vitest";
import { parseEnv } from "@/lib/env";

describe("parseEnv", () => {
  it("accepts a fully-populated, valid configuration", () => {
    const env = parseEnv({
      STRIPE_SECRET_KEY: "sk_test_123",
      STRIPE_WEBHOOK_SECRET: "whsec_123",
      NEXT_PUBLIC_SITE_URL: "https://tailtelier.com",
      DATABASE_URL: "postgres://user:pass@host/db",
      RESEND_API_KEY: "re_123",
      EMAIL_FROM: "Tailtelier <orders@tailtelier.com>",
    });
    expect(env.STRIPE_SECRET_KEY).toBe("sk_test_123");
    expect(env.DATABASE_URL).toBe("postgres://user:pass@host/db");
  });

  it("treats every var as optional (an empty source is valid)", () => {
    const env = parseEnv({});
    expect(env.STRIPE_SECRET_KEY).toBeUndefined();
    expect(env.NEXT_PUBLIC_SITE_URL).toBeUndefined();
  });

  it("treats empty / whitespace-only strings as unset", () => {
    const env = parseEnv({ STRIPE_SECRET_KEY: "", RESEND_API_KEY: "   " });
    expect(env.STRIPE_SECRET_KEY).toBeUndefined();
    expect(env.RESEND_API_KEY).toBeUndefined();
  });

  it("accepts the postgresql:// scheme as well as postgres://", () => {
    const env = parseEnv({ DATABASE_URL: "postgresql://user@host/db" });
    expect(env.DATABASE_URL).toBe("postgresql://user@host/db");
  });

  it("accepts an ADMIN_PASSWORD of at least 8 characters", () => {
    const env = parseEnv({ ADMIN_PASSWORD: "long-enough" });
    expect(env.ADMIN_PASSWORD).toBe("long-enough");
  });

  it("leaves ADMIN_PASSWORD unset when absent (admin portal disabled)", () => {
    expect(parseEnv({}).ADMIN_PASSWORD).toBeUndefined();
  });

  it("rejects a too-short ADMIN_PASSWORD with a descriptive message", () => {
    expect(() => parseEnv({ ADMIN_PASSWORD: "short" })).toThrow(
      "ADMIN_PASSWORD must be at least 8 characters"
    );
  });

  it("accepts EMAIL_FROM as a plain address or with a display name", () => {
    expect(parseEnv({ EMAIL_FROM: "orders@tailtelier.com" }).EMAIL_FROM).toBe(
      "orders@tailtelier.com"
    );
    expect(
      parseEnv({ EMAIL_FROM: "Tailtelier <orders@tailtelier.com>" }).EMAIL_FROM
    ).toBe("Tailtelier <orders@tailtelier.com>");
  });

  it("leaves EMAIL_FROM unset when absent (email disabled)", () => {
    expect(parseEnv({}).EMAIL_FROM).toBeUndefined();
  });

  it("rejects an EMAIL_FROM that isn't a valid address", () => {
    expect(() => parseEnv({ EMAIL_FROM: "Tailtelier" })).toThrow(
      "EMAIL_FROM must be an email address"
    );
  });

  it.each([
    ["gmail.com", "Tailtelier <orders@gmail.com>"],
    ["gmail.com", "orders@GMAIL.com"],
    ["outlook.com", "me@outlook.com"],
    ["icloud.com", "Shop <shop@icloud.com>"],
  ])(
    "rejects EMAIL_FROM on the unverifiable %s domain",
    (domain, value) => {
      expect(() => parseEnv({ EMAIL_FROM: value })).toThrow(
        `EMAIL_FROM domain "${domain}" can't be verified in Resend`
      );
    }
  );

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
