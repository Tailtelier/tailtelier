import { describe, it, expect, vi } from "vitest";
import { betterAuth } from "better-auth";
import { getCookies } from "better-auth/cookies";
import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import * as sharedSchema from "@tailtelier/shared/db/schema";
import { parseEnv } from "@/lib/env";
import {
  ADMIN_AUTH_ISSUER,
  adminAuthDrizzleSchema,
  buildAuthOptions,
} from "@/lib/auth";
import {
  ADMIN_RATE_LIMIT_RULES,
  deriveAuthMethodFromContext,
  getAdminCookieConfig,
  isEmailAllowlisted,
  shouldUseHostCookies,
} from "@/lib/auth-config";

const VALID_SECRET = "a1b2c3d4e5f6g7h8i9j0k1l2m3n4o5p6";

function makeTestDb() {
  return drizzle(neon("postgresql://user:pass@localhost:5432/tailtelier"), {
    schema: sharedSchema,
  });
}

describe("cookie configuration (__Host- in production/HTTPS, HTTP-usable in local dev)", () => {
  it("enforces __Host- prefix, HttpOnly, Secure, SameSite=Strict, Path=/, and no Domain in production HTTPS", () => {
    const config = parseEnv({
      DATABASE_URL: "postgresql://user:pass@localhost:5432/tailtelier",
      BETTER_AUTH_SECRET: VALID_SECRET,
      BETTER_AUTH_URL: "https://admin.tailtelier.com",
      ADMIN_ALLOWED_EMAILS: "founder@tailtelier.com",
      NODE_ENV: "production",
    });

    expect(shouldUseHostCookies(config)).toBe(true);
    const cookieCfg = getAdminCookieConfig(config);
    expect(cookieCfg.sessionCookieName).toBe(
      "__Host-tailtelier_admin.session_token"
    );

    const options = buildAuthOptions({ db: makeTestDb(), config });
    const cookies = getCookies(options);

    // Must be `__Host-...` without double-prefixing `__Secure-__Host-...`.
    expect(cookies.sessionToken.name).toBe(
      "__Host-tailtelier_admin.session_token"
    );
    expect(cookies.sessionToken.attributes.httpOnly).toBe(true);
    expect(cookies.sessionToken.attributes.secure).toBe(true);
    expect(cookies.sessionToken.attributes.sameSite).toBe("strict");
    expect(cookies.sessionToken.attributes.path).toBe("/");
    expect(cookies.sessionToken.attributes.domain).toBeUndefined();
  });

  it("enforces __Host- + Secure in production even when BETTER_AUTH_URL is unset (Vercel previews)", () => {
    const config = parseEnv({
      DATABASE_URL: "postgresql://user:pass@localhost:5432/tailtelier",
      BETTER_AUTH_SECRET: VALID_SECRET,
      ADMIN_ALLOWED_EMAILS: "founder@tailtelier.com",
      NODE_ENV: "production",
    });

    expect(shouldUseHostCookies(config)).toBe(true);
    const options = buildAuthOptions({ db: makeTestDb(), config });
    const cookies = getCookies(options);
    expect(cookies.sessionToken.name).toBe(
      "__Host-tailtelier_admin.session_token"
    );
    expect(cookies.sessionToken.attributes.secure).toBe(true);
    expect(cookies.sessionToken.attributes.httpOnly).toBe(true);
    expect(cookies.sessionToken.attributes.sameSite).toBe("strict");
    expect(cookies.sessionToken.attributes.path).toBe("/");
    expect(cookies.sessionToken.attributes.domain).toBeUndefined();
    expect(options.advanced?.trustedProxyHeaders).toBe(true);
  });

  it("allows plain HTTP localhost cookies in local development", () => {
    const config = parseEnv({
      DATABASE_URL: "postgresql://user:pass@localhost:5432/tailtelier",
      BETTER_AUTH_SECRET: VALID_SECRET,
      BETTER_AUTH_URL: "http://localhost:4322",
      ADMIN_ALLOWED_EMAILS: "founder@tailtelier.com",
      NODE_ENV: "development",
    });

    expect(shouldUseHostCookies(config)).toBe(false);
    const options = buildAuthOptions({ db: makeTestDb(), config });
    const cookies = getCookies(options);
    expect(cookies.sessionToken.name).toBe("tailtelier_admin.session_token");
    expect(cookies.sessionToken.attributes.httpOnly).toBe(true);
    expect(cookies.sessionToken.attributes.secure).toBe(false);
    expect(cookies.sessionToken.attributes.sameSite).toBe("strict");
    expect(cookies.sessionToken.attributes.path).toBe("/");
    expect(cookies.sessionToken.attributes.domain).toBeUndefined();
  });

  it("keeps OAuth state cookies SameSite=Lax so Google OAuth redirect callbacks succeed", () => {
    const config = parseEnv({
      DATABASE_URL: "postgresql://user:pass@localhost:5432/tailtelier",
      BETTER_AUTH_SECRET: VALID_SECRET,
      BETTER_AUTH_URL: "https://admin.tailtelier.com",
      ADMIN_ALLOWED_EMAILS: "founder@tailtelier.com",
      NODE_ENV: "production",
    });

    const options = buildAuthOptions({ db: makeTestDb(), config });
    expect(options.advanced?.cookies?.state?.attributes?.sameSite).toBe("lax");
    expect(options.advanced?.cookies?.oauth_state?.attributes?.sameSite).toBe(
      "lax"
    );
    expect(options.advanced?.cookies?.state?.attributes?.secure).toBe(true);
    expect(options.advanced?.cookies?.state?.attributes?.httpOnly).toBe(true);
  });
});

describe("buildAuthOptions security posture & Drizzle schema compatibility", () => {
  it("disables open signup, disables cookieCache, enables DB rate limiting, and configures MFA plugins", () => {
    const config = parseEnv({
      DATABASE_URL: "postgresql://user:pass@localhost:5432/tailtelier",
      BETTER_AUTH_SECRET: VALID_SECRET,
      BETTER_AUTH_URL: "https://admin.tailtelier.com",
      ADMIN_ALLOWED_EMAILS: "founder@tailtelier.com",
      NODE_ENV: "production",
    });

    const options = buildAuthOptions({ db: makeTestDb(), config });

    expect(options.emailAndPassword?.enabled).toBe(true);
    expect(options.emailAndPassword?.disableSignUp).toBe(true);
    expect(options.session?.cookieCache?.enabled).toBe(false);
    expect(options.socialProviders).toBeUndefined();

    // Database-backed rate limiting across serverless instances
    expect(options.rateLimit?.enabled).toBe(true);
    expect(options.rateLimit?.storage).toBe("database");
    expect(options.rateLimit?.customRules).toEqual(ADMIN_RATE_LIMIT_RULES);
    expect(ADMIN_RATE_LIMIT_RULES["/sign-in/email"]).toEqual({
      window: 60,
      max: 5,
    });
    expect(ADMIN_RATE_LIMIT_RULES["/two-factor/verify-totp"]).toEqual({
      window: 60,
      max: 5,
    });
    expect(ADMIN_RATE_LIMIT_RULES["/two-factor/verify-backup-code"]).toEqual({
      window: 300,
      max: 3,
    });
    expect(ADMIN_RATE_LIMIT_RULES["/passkey/verify-authentication"]).toEqual({
      window: 60,
      max: 5,
    });

    // Plugins: twoFactor, passkey (userVerification: required), nextCookies LAST
    const plugins = options.plugins ?? [];
    expect(plugins.map((p) => p.id)).toEqual([
      "two-factor",
      "passkey",
      "next-cookies",
    ]);

    const twoFactorPlugin = plugins[0] as { options?: { issuer?: string } };
    expect(twoFactorPlugin.options?.issuer).toBe(ADMIN_AUTH_ISSUER);

    const passkeyPlugin = plugins[1] as {
      options?: {
        rpName?: string;
        rpID?: string;
        authenticatorSelection?: { userVerification?: string };
      };
    };
    expect(passkeyPlugin.options?.rpName).toBe(ADMIN_AUTH_ISSUER);
    expect(passkeyPlugin.options?.rpID).toBe("admin.tailtelier.com");
    expect(passkeyPlugin.options?.authenticatorSelection?.userVerification).toBe(
      "required"
    );
  });

  it("enables optional Google OAuth only when both client ID and secret are configured", () => {
    const config = parseEnv({
      DATABASE_URL: "postgresql://user:pass@localhost:5432/tailtelier",
      BETTER_AUTH_SECRET: VALID_SECRET,
      BETTER_AUTH_URL: "https://admin.tailtelier.com",
      ADMIN_ALLOWED_EMAILS: "founder@tailtelier.com",
      GOOGLE_CLIENT_ID: "google-id",
      GOOGLE_CLIENT_SECRET: "google-secret",
      NODE_ENV: "production",
    });

    const options = buildAuthOptions({ db: makeTestDb(), config });
    expect(options.socialProviders?.google).toMatchObject({
      clientId: "google-id",
      clientSecret: "google-secret",
    });
  });

  it("validates adminAuthDrizzleSchema against Better Auth's built-in Drizzle schema check with zero mismatches", async () => {
    const config = parseEnv({
      DATABASE_URL: "postgresql://user:pass@localhost:5432/tailtelier",
      BETTER_AUTH_SECRET: VALID_SECRET,
      BETTER_AUTH_URL: "https://admin.tailtelier.com",
      ADMIN_ALLOWED_EMAILS: "founder@tailtelier.com",
      NODE_ENV: "production",
    });

    expect(Object.keys(adminAuthDrizzleSchema).sort()).toEqual([
      "account",
      "passkey",
      "rateLimit",
      "session",
      "twoFactor",
      "user",
      "verification",
    ]);

    const auth = betterAuth(buildAuthOptions({ db: makeTestDb(), config }));
    // Better Auth runs `findDrizzleSchemaProblems` during context creation
    // (pure local metadata introspection, no live Postgres connection).
    const ctx = await auth.$context;
    expect(ctx.authCookies.sessionToken.name).toBe(
      "__Host-tailtelier_admin.session_token"
    );
    expect(ctx.options.session?.cookieCache?.enabled).toBe(false);
    expect(ctx.options.rateLimit?.storage).toBe("database");
  });
});

describe("allowlist and databaseHooks enforcement", () => {
  it("isEmailAllowlisted normalizes casing/whitespace and fails closed on empty allowlist", () => {
    expect(isEmailAllowlisted("founder@tailtelier.com", [])).toBe(false);
    expect(isEmailAllowlisted(null, ["founder@tailtelier.com"])).toBe(false);
    expect(isEmailAllowlisted("  FOUNDER@TAILTELIER.COM ", ["founder@tailtelier.com"])).toBe(
      true
    );
    expect(isEmailAllowlisted("outsider@example.com", ["founder@tailtelier.com"])).toBe(
      false
    );
  });

  it("blocks user creation for non-allowlisted emails and normalizes allowlisted emails", async () => {
    const config = parseEnv({
      DATABASE_URL: "postgresql://user:pass@localhost:5432/tailtelier",
      BETTER_AUTH_SECRET: VALID_SECRET,
      ADMIN_ALLOWED_EMAILS: "founder@tailtelier.com",
    });
    const options = buildAuthOptions({ db: makeTestDb(), config });
    const beforeCreateUser = options.databaseHooks?.user?.create?.before;
    expect(beforeCreateUser).toBeDefined();

    await expect(
      beforeCreateUser!(
        {
          id: "u1",
          name: "Outsider",
          email: "outsider@example.com",
          emailVerified: true,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
        null
      )
    ).rejects.toThrow("not authorized");

    const allowed = await beforeCreateUser!(
      {
        id: "u2",
        name: "Founder",
        email: "  Founder@Tailtelier.com ",
        emailVerified: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      null
    );
    expect(allowed).toMatchObject({
      data: { email: "founder@tailtelier.com" },
    });
  });

  it("blocks session creation for non-allowlisted users and records authMethod for allowlisted users", async () => {
    const config = parseEnv({
      DATABASE_URL: "postgresql://user:pass@localhost:5432/tailtelier",
      BETTER_AUTH_SECRET: VALID_SECRET,
      ADMIN_ALLOWED_EMAILS: "founder@tailtelier.com",
    });
    const options = buildAuthOptions({ db: makeTestDb(), config });
    const beforeCreateSession = options.databaseHooks?.session?.create?.before;
    expect(beforeCreateSession).toBeDefined();

    const makeMockContext = (
      email: string,
      path: string,
      params?: Record<string, string>
    ) =>
      ({
        path,
        params,
        context: {
          internalAdapter: {
            findUserById: vi.fn().mockResolvedValue({ id: "u1", email }),
          },
        },
      }) as unknown as Parameters<NonNullable<typeof beforeCreateSession>>[1];

    const baseSession = {
      id: "s1",
      userId: "u1",
      token: "tok",
      expiresAt: new Date(Date.now() + 60_000),
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    await expect(
      beforeCreateSession!(
        baseSession,
        makeMockContext("revoked@tailtelier.com", "/sign-in/email")
      )
    ).rejects.toThrow("not authorized");

    const passkeySession = await beforeCreateSession!(
      baseSession,
      makeMockContext("founder@tailtelier.com", "/passkey/verify-authentication")
    );
    expect(passkeySession).toMatchObject({
      data: { authMethod: "passkey" },
    });

    const totpSession = await beforeCreateSession!(
      baseSession,
      makeMockContext("founder@tailtelier.com", "/two-factor/verify-totp")
    );
    expect(totpSession).toMatchObject({
      data: { authMethod: "totp" },
    });

    const googleSession = await beforeCreateSession!(
      baseSession,
      makeMockContext("founder@tailtelier.com", "/callback/:id", {
        id: "google",
      })
    );
    expect(googleSession).toMatchObject({
      data: { authMethod: "google" },
    });
  });

  it("deriveAuthMethodFromContext maps all auth endpoints accurately", () => {
    expect(deriveAuthMethodFromContext({ path: "/sign-in/email" })).toBe(
      "password"
    );
    expect(
      deriveAuthMethodFromContext({ path: "/two-factor/verify-totp" })
    ).toBe("totp");
    expect(
      deriveAuthMethodFromContext({ path: "/two-factor/verify-backup-code" })
    ).toBe("backup_code");
    expect(
      deriveAuthMethodFromContext({ path: "/passkey/verify-authentication" })
    ).toBe("passkey");
    expect(
      deriveAuthMethodFromContext({ path: "/passkey/verify-registration" })
    ).toBe("passkey");
    expect(
      deriveAuthMethodFromContext({
        path: "/callback/:id",
        params: { id: "google" },
      })
    ).toBe("google");
    expect(deriveAuthMethodFromContext({ path: "/two-factor/disable" })).toBe(
      "password"
    );
    expect(deriveAuthMethodFromContext(null)).toBeUndefined();
  });
});

describe("hooks.after TOTP and backup-code session elevation", () => {
  function makeMockDbForUpdate() {
    const where = vi.fn().mockResolvedValue(undefined);
    const set = vi.fn().mockReturnValue({ where });
    const update = vi.fn().mockReturnValue({ set });
    return {
      db: { update } as unknown as ReturnType<typeof makeTestDb>,
      update,
      set,
      where,
    };
  }

  function makeConfig() {
    return parseEnv({
      DATABASE_URL: "postgresql://user:pass@localhost:5432/tailtelier",
      BETTER_AUTH_SECRET: VALID_SECRET,
      BETTER_AUTH_URL: "https://admin.tailtelier.com",
      ADMIN_ALLOWED_EMAILS: "founder@tailtelier.com",
      NODE_ENV: "production",
    });
  }

  it("elevates an existing password session to authMethod='totp' when /two-factor/verify-totp succeeds", async () => {
    const { db, update, set, where } = makeMockDbForUpdate();
    const options = buildAuthOptions({ db, config: makeConfig() });
    const afterHook = options.hooks?.after;
    expect(afterHook).toBeDefined();

    await afterHook!({
      path: "/two-factor/verify-totp",
      context: {
        returned: { token: "tok", user: { id: "u1" } },
        session: { session: { id: "sess_existing" }, user: { id: "u1" } },
        newSession: null,
      },
    } as never);

    expect(update).toHaveBeenCalledWith(sharedSchema.adminSessions);
    expect(set).toHaveBeenCalledWith(
      expect.objectContaining({
        authMethod: "totp",
        updatedAt: expect.any(Date),
      })
    );
    expect(where).toHaveBeenCalledTimes(1);
  });

  it("elevates a replaced/new session to authMethod='totp' or 'backup_code' when newSession is present", async () => {
    const { db, set } = makeMockDbForUpdate();
    const options = buildAuthOptions({ db, config: makeConfig() });
    const afterHook = options.hooks?.after;

    await afterHook!({
      path: "/two-factor/verify-totp",
      context: {
        returned: { token: "new_tok", user: { id: "u1" } },
        session: { session: { id: "sess_old" }, user: { id: "u1" } },
        newSession: { session: { id: "sess_new" }, user: { id: "u1" } },
      },
    } as never);

    expect(set).toHaveBeenLastCalledWith(
      expect.objectContaining({ authMethod: "totp" })
    );

    await afterHook!({
      path: "/two-factor/verify-backup-code",
      context: {
        returned: { token: "new_tok", user: { id: "u1" } },
        session: null,
        newSession: { session: { id: "sess_backup" }, user: { id: "u1" } },
      },
    } as never);

    expect(set).toHaveBeenLastCalledWith(
      expect.objectContaining({ authMethod: "backup_code" })
    );
  });

  it("does NOT elevate session when /two-factor/verify-totp fails with an APIError or Error", async () => {
    const { APIError } = await import("better-auth/api");
    const { db, update } = makeMockDbForUpdate();
    const options = buildAuthOptions({ db, config: makeConfig() });
    const afterHook = options.hooks?.after;

    await afterHook!({
      path: "/two-factor/verify-totp",
      context: {
        returned: new APIError("UNAUTHORIZED", { message: "Invalid code" }),
        session: { session: { id: "sess_existing" }, user: { id: "u1" } },
        newSession: null,
      },
    } as never);

    await afterHook!({
      path: "/two-factor/verify-totp",
      context: {
        returned: new Error("Unexpected error"),
        session: { session: { id: "sess_existing" }, user: { id: "u1" } },
        newSession: null,
      },
    } as never);

    await afterHook!({
      path: "/two-factor/verify-totp",
      context: {
        returned: undefined,
        session: { session: { id: "sess_existing" }, user: { id: "u1" } },
        newSession: null,
      },
    } as never);

    expect(update).not.toHaveBeenCalled();
  });

  it("ignores unrelated endpoints in hooks.after", async () => {
    const { db, update } = makeMockDbForUpdate();
    const options = buildAuthOptions({ db, config: makeConfig() });
    const afterHook = options.hooks?.after;

    await afterHook!({
      path: "/sign-in/email",
      context: {
        returned: { token: "tok", user: { id: "u1" } },
        session: { session: { id: "sess_1" }, user: { id: "u1" } },
        newSession: null,
      },
    } as never);

    expect(update).not.toHaveBeenCalled();
  });
});

describe("password reset & change-password security controls", () => {
  it("configures rate limits, session revocation on reset, and 30-minute reset TTL", () => {
    const config = parseEnv({
      DATABASE_URL: "postgresql://user:pass@localhost:5432/tailtelier",
      BETTER_AUTH_SECRET: VALID_SECRET,
      BETTER_AUTH_URL: "https://admin.tailtelier.com",
      ADMIN_ALLOWED_EMAILS: "founder@tailtelier.com",
      NODE_ENV: "production",
    });

    const options = buildAuthOptions({ db: makeTestDb(), config });

    expect(options.emailAndPassword?.revokeSessionsOnPasswordReset).toBe(true);
    expect(options.emailAndPassword?.resetPasswordTokenExpiresIn).toBe(1800);
    // Email reset callback is omitted when RESEND_API_KEY / EMAIL_FROM are unset.
    expect(options.emailAndPassword?.sendResetPassword).toBeUndefined();

    expect(ADMIN_RATE_LIMIT_RULES["/request-password-reset"]).toEqual({
      window: 300,
      max: 3,
    });
    expect(ADMIN_RATE_LIMIT_RULES["/reset-password"]).toEqual({
      window: 300,
      max: 5,
    });
    expect(ADMIN_RATE_LIMIT_RULES["/change-password"]).toEqual({
      window: 60,
      max: 5,
    });
  });

  it("sends reset email only for allowlisted studio emails when Resend is configured", async () => {
    const deliver = vi.fn().mockResolvedValue(true);
    const config = parseEnv({
      DATABASE_URL: "postgresql://user:pass@localhost:5432/tailtelier",
      BETTER_AUTH_SECRET: VALID_SECRET,
      BETTER_AUTH_URL: "https://admin.tailtelier.com",
      NEXT_PUBLIC_SITE_URL: "https://tailtelier.com/",
      RESEND_API_KEY: "re_test_123",
      EMAIL_FROM: "Tailtelier <orders@tailtelier.com>",
      ADMIN_ALLOWED_EMAILS: "founder@tailtelier.com",
      NODE_ENV: "production",
    });

    const options = buildAuthOptions({
      db: makeTestDb(),
      config,
      sendPasswordResetEmail: deliver,
    });
    const sendReset = options.emailAndPassword?.sendResetPassword;
    expect(sendReset).toBeDefined();

    // Removed / non-allowlisted admin must NOT receive a password reset link.
    await sendReset!({
      user: {
        id: "u_old",
        email: "former@tailtelier.com",
        name: "Former Admin",
        emailVerified: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      url: "https://admin.tailtelier.com/api/auth/reset-password/tok1?callbackURL=%2Freset-password",
      token: "tok1",
    });
    expect(deliver).not.toHaveBeenCalled();

    // Allowlisted admin receives the reset link with brand logo URL.
    await sendReset!({
      user: {
        id: "u1",
        email: "founder@tailtelier.com",
        name: "Tony Lin",
        emailVerified: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      url: "https://admin.tailtelier.com/api/auth/reset-password/tok2?callbackURL=%2Freset-password",
      token: "tok2",
    });
    expect(deliver).toHaveBeenCalledTimes(1);
    expect(deliver).toHaveBeenCalledWith({
      to: "founder@tailtelier.com",
      name: "Tony Lin",
      resetUrl:
        "https://admin.tailtelier.com/api/auth/reset-password/tok2?callbackURL=%2Freset-password",
      expiresInMinutes: 30,
      logoUrl: "https://tailtelier.com/logo.png",
    });
  });

  it("preserves prior authMethod on /change-password session rotation without upgrading password-only sessions", () => {
    expect(
      deriveAuthMethodFromContext({
        path: "/change-password",
        context: { session: { session: { authMethod: "passkey" } } },
      })
    ).toBe("passkey");

    expect(
      deriveAuthMethodFromContext({
        path: "/change-password",
        context: { session: { session: { authMethod: "totp" } } },
      })
    ).toBe("totp");

    expect(
      deriveAuthMethodFromContext({
        path: "/change-password",
        context: { session: { session: { authMethod: "password" } } },
      })
    ).toBe("password");

    expect(
      deriveAuthMethodFromContext({
        path: "/change-password",
        context: { session: { session: { authMethod: "unexpected" } } },
      })
    ).toBeUndefined();
  });
});
