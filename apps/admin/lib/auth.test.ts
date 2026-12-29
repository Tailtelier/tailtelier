import { createHmac } from "node:crypto";
import { describe, it, expect, vi } from "vitest";
import { betterAuth } from "better-auth";
import { memoryAdapter } from "better-auth/adapters/memory";
import { getCookies } from "better-auth/cookies";
import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import * as sharedSchema from "@tailtelier/shared/db/schema";
import { parseEnv } from "@/lib/env";
import {
  ADMIN_AUTH_ISSUER,
  adminAuthDrizzleSchema,
  buildAuthOptions,
  enforceAuthEndpointMfa,
} from "@/lib/auth";
import {
  ADMIN_RATE_LIMIT_RULES,
  deriveAuthMethodFromContext,
  evaluateUnverifiedSessionAuthAccess,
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
  it("enforces __Host- prefix, HttpOnly, Secure, SameSite=Lax, Path=/, and no Domain in production HTTPS", () => {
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
    expect(cookies.sessionToken.attributes.sameSite).toBe("lax");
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
    expect(cookies.sessionToken.attributes.sameSite).toBe("lax");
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
    expect(cookies.sessionToken.attributes.sameSite).toBe("lax");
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
  function makeMockDbForUpdate(opts?: {
    passkeyRows?: Array<{ id: string }>;
    accountRows?: Array<{ providerId: string }>;
  }) {
    const passkeyRows = opts?.passkeyRows ?? [];
    const accountRows = opts?.accountRows ?? [{ providerId: "credential" }];
    const where = vi.fn().mockResolvedValue(undefined);
    const set = vi.fn().mockReturnValue({ where });
    const update = vi.fn().mockReturnValue({ set });
    const select = vi.fn().mockImplementation(() => ({
      from: (table: unknown) => ({
        where: () => {
          const rows =
            table === sharedSchema.adminPasskeys ? passkeyRows : accountRows;
          return Object.assign(Promise.resolve(rows), {
            limit: () => Promise.resolve(rows),
          });
        },
      }),
    }));
    return {
      db: { update, select } as unknown as ReturnType<typeof makeTestDb>,
      update,
      set,
      where,
      select,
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

  it("elevates an existing password session to authMethod='totp' when /two-factor/verify-totp succeeds during first-time enrollment", async () => {
    const { db, update, set, where } = makeMockDbForUpdate();
    const options = buildAuthOptions({ db, config: makeConfig() });
    const afterHook = options.hooks?.after;
    expect(afterHook).toBeDefined();

    await afterHook!({
      path: "/two-factor/verify-totp",
      context: {
        returned: { token: "tok", user: { id: "u1" } },
        session: {
          session: { id: "sess_existing", authMethod: "password" },
          user: { id: "u1", twoFactorEnabled: false },
        },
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
        session: {
          session: { id: "sess_old", authMethod: "password" },
          user: { id: "u1", twoFactorEnabled: false },
        },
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

  it("refuses to elevate a password-only session in hooks.after if the account already has a passkey or Google account (defense-in-depth)", async () => {
    const withPasskey = makeMockDbForUpdate({
      passkeyRows: [{ id: "pk_existing" }],
    });
    const optionsWithPasskey = buildAuthOptions({
      db: withPasskey.db,
      config: makeConfig(),
    });
    await optionsWithPasskey.hooks!.after!({
      path: "/two-factor/verify-totp",
      context: {
        returned: { token: "tok", user: { id: "u1" } },
        session: {
          session: { id: "sess_pw", authMethod: "password" },
          user: { id: "u1", twoFactorEnabled: false },
        },
        newSession: null,
      },
    } as never);
    expect(withPasskey.update).not.toHaveBeenCalled();

    const withGoogle = makeMockDbForUpdate({
      accountRows: [{ providerId: "credential" }, { providerId: "google" }],
    });
    const optionsWithGoogle = buildAuthOptions({
      db: withGoogle.db,
      config: makeConfig(),
    });
    await optionsWithGoogle.hooks!.after!({
      path: "/two-factor/verify-totp",
      context: {
        returned: { token: "tok", user: { id: "u1" } },
        session: {
          session: { id: "sess_pw", authMethod: "password" },
          user: { id: "u1", twoFactorEnabled: false },
        },
        newSession: null,
      },
    } as never);
    expect(withGoogle.update).not.toHaveBeenCalled();

    // Un-MFA'd existing session must also never be elevated via verify-backup-code.
    const noFactors = makeMockDbForUpdate();
    const optionsNoFactors = buildAuthOptions({
      db: noFactors.db,
      config: makeConfig(),
    });
    await optionsNoFactors.hooks!.after!({
      path: "/two-factor/verify-backup-code",
      context: {
        returned: { token: "tok", user: { id: "u1" } },
        session: {
          session: { id: "sess_pw", authMethod: "password" },
          user: { id: "u1", twoFactorEnabled: false },
        },
        newSession: null,
      },
    } as never);
    expect(noFactors.update).not.toHaveBeenCalled();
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

describe("TAIL-55 MFA enforcement on /api/auth/* endpoints", () => {
  const ALLOWED_EMAILS = ["founder@tailtelier.com"] as const;

  const ALWAYS_BLOCKED_MANAGEMENT_PATHS = [
    "/change-password",
    "/list-sessions",
    "/revoke-session",
    "/revoke-other-sessions",
    "/revoke-sessions",
    "/passkey/delete-passkey",
    "/passkey/update-passkey",
    "/passkey/list-user-passkeys",
    "/unlink-account",
    "/link-social",
    "/list-accounts",
    "/update-user",
    "/delete-user",
    "/update-session",
    "/two-factor/disable",
    "/two-factor/generate-backup-codes",
    "/two-factor/get-totp-uri",
    "/two-factor/verify-backup-code",
  ] as const;

  const FACTOR_ENROLLMENT_PATHS = [
    "/two-factor/enable",
    "/two-factor/verify-totp",
    "/passkey/generate-register-options",
    "/passkey/verify-registration",
  ] as const;

  const ALWAYS_ALLOWED_UNVERIFIED_PATHS = [
    "/sign-out",
    "/get-session",
    "/passkey/generate-authenticate-options",
    "/passkey/verify-authentication",
    "/sign-in/social",
    "/callback/:id",
    "/callback/google",
    "/sign-in/email",
    "/request-password-reset",
    "/reset-password",
  ] as const;

  it("blocks a password-only session with an existing passkey from enrolling new factors and from all account/session management endpoints", async () => {
    const activeSession = {
      session: { id: "s1", authMethod: "password" },
      user: {
        id: "u1",
        email: "founder@tailtelier.com",
        twoFactorEnabled: false,
      },
    };
    const loadFactors = vi.fn().mockResolvedValue({
      hasPasskey: true,
      hasGoogleAccount: false,
    });

    for (const path of [
      ...FACTOR_ENROLLMENT_PATHS,
      ...ALWAYS_BLOCKED_MANAGEMENT_PATHS,
    ]) {
      await expect(
        enforceAuthEndpointMfa({
          path,
          activeSession,
          allowedEmails: ALLOWED_EMAILS,
          loadFactors,
        })
      ).rejects.toMatchObject({ status: "FORBIDDEN" });
    }

    for (const path of ALWAYS_ALLOWED_UNVERIFIED_PATHS) {
      await expect(
        enforceAuthEndpointMfa({
          path,
          activeSession,
          allowedEmails: ALLOWED_EMAILS,
          loadFactors,
        })
      ).resolves.toBeUndefined();
    }
  });

  it("blocks a password-only session with an existing Google account from enrolling new passkeys or TOTP", async () => {
    const activeSession = {
      session: { id: "s1", authMethod: "password" },
      user: {
        id: "u1",
        email: "founder@tailtelier.com",
        twoFactorEnabled: false,
      },
    };
    const loadFactors = vi.fn().mockResolvedValue({
      hasPasskey: false,
      hasGoogleAccount: true,
    });

    for (const path of [
      ...FACTOR_ENROLLMENT_PATHS,
      ...ALWAYS_BLOCKED_MANAGEMENT_PATHS,
    ]) {
      await expect(
        enforceAuthEndpointMfa({
          path,
          activeSession,
          allowedEmails: ALLOWED_EMAILS,
          loadFactors,
        })
      ).rejects.toMatchObject({ status: "FORBIDDEN" });
    }
  });

  it("allows a brand-new admin with zero enrolled MFA factors to enroll TOTP or Passkey while still blocking account/session management", async () => {
    const activeSession = {
      session: { id: "s1", authMethod: "password" },
      user: {
        id: "u1",
        email: "founder@tailtelier.com",
        twoFactorEnabled: false,
      },
    };
    const loadFactors = vi.fn().mockResolvedValue({
      hasPasskey: false,
      hasGoogleAccount: false,
    });

    for (const path of FACTOR_ENROLLMENT_PATHS) {
      await expect(
        enforceAuthEndpointMfa({
          path,
          activeSession,
          allowedEmails: ALLOWED_EMAILS,
          loadFactors,
        })
      ).resolves.toBeUndefined();
    }

    for (const path of ALWAYS_BLOCKED_MANAGEMENT_PATHS) {
      await expect(
        enforceAuthEndpointMfa({
          path,
          activeSession,
          allowedEmails: ALLOWED_EMAILS,
          loadFactors,
        })
      ).rejects.toMatchObject({ status: "FORBIDDEN" });
    }
  });

  it("allows unauthenticated 2FA sign-in verification (/two-factor/verify-totp and /verify-backup-code) when no active session exists", async () => {
    const loadFactors = vi.fn();

    await expect(
      enforceAuthEndpointMfa({
        path: "/two-factor/verify-totp",
        activeSession: null,
        allowedEmails: ALLOWED_EMAILS,
        loadFactors,
      })
    ).resolves.toBeUndefined();

    await expect(
      enforceAuthEndpointMfa({
        path: "/two-factor/verify-backup-code",
        activeSession: null,
        allowedEmails: ALLOWED_EMAILS,
        loadFactors,
      })
    ).resolves.toBeUndefined();

    expect(loadFactors).not.toHaveBeenCalled();
  });

  it("allows MFA-verified sessions (passkey, totp, backup_code, google) on all management and enrollment endpoints", async () => {
    const verifiedCases = [
      {
        authMethod: "passkey",
        twoFactorEnabled: false,
        hasPasskey: true,
        hasGoogleAccount: false,
      },
      {
        authMethod: "google",
        twoFactorEnabled: false,
        hasPasskey: false,
        hasGoogleAccount: true,
      },
      {
        authMethod: "totp",
        twoFactorEnabled: true,
        hasPasskey: false,
        hasGoogleAccount: false,
      },
      {
        authMethod: "backup_code",
        twoFactorEnabled: true,
        hasPasskey: false,
        hasGoogleAccount: false,
      },
    ] as const;

    for (const c of verifiedCases) {
      for (const path of [
        ...FACTOR_ENROLLMENT_PATHS,
        ...ALWAYS_BLOCKED_MANAGEMENT_PATHS,
      ]) {
        await expect(
          enforceAuthEndpointMfa({
            path,
            activeSession: {
              session: { id: "s1", authMethod: c.authMethod },
              user: {
                id: "u1",
                email: "founder@tailtelier.com",
                twoFactorEnabled: c.twoFactorEnabled,
              },
            },
            allowedEmails: ALLOWED_EMAILS,
            loadFactors: async () => ({
              hasPasskey: c.hasPasskey,
              hasGoogleAccount: c.hasGoogleAccount,
            }),
          })
        ).resolves.toBeUndefined();
      }
    }
  });

  it("blocks active sessions with null/unknown authMethod even when twoFactorEnabled is true", async () => {
    for (const authMethod of [null, undefined, "unknown"]) {
      await expect(
        enforceAuthEndpointMfa({
          path: "/list-sessions",
          activeSession: {
            session: { id: "s1", authMethod },
            user: {
              id: "u1",
              email: "founder@tailtelier.com",
              twoFactorEnabled: true,
            },
          },
          allowedEmails: ALLOWED_EMAILS,
          loadFactors: async () => ({
            hasPasskey: false,
            hasGoogleAccount: false,
          }),
        })
      ).rejects.toMatchObject({ status: "FORBIDDEN" });
    }
  });

  it("evaluateUnverifiedSessionAuthAccess returns specific denial reasons and strips trailing slashes", () => {
    expect(
      evaluateUnverifiedSessionAuthAccess({
        path: "/passkey/generate-register-options/",
        twoFactorEnabled: false,
        hasPasskey: true,
        hasGoogleAccount: false,
      })
    ).toEqual({ allowed: false, reason: "factor_already_enrolled" });

    expect(
      evaluateUnverifiedSessionAuthAccess({
        path: "/list-sessions/",
        twoFactorEnabled: false,
        hasPasskey: false,
        hasGoogleAccount: false,
      })
    ).toEqual({ allowed: false, reason: "mfa_required" });
  });

  it("blocks passkey.registration.afterVerification and session.create.before when an un-MFA'd session already has an enrolled factor (defense-in-depth)", async () => {
    const makeMockDb = (opts: {
      passkeyRows?: Array<{ id: string }>;
      accountRows?: Array<{ providerId: string }>;
    }) => {
      const passkeyRows = opts.passkeyRows ?? [];
      const accountRows = opts.accountRows ?? [{ providerId: "credential" }];
      const where = vi.fn().mockResolvedValue(undefined);
      const set = vi.fn().mockReturnValue({ where });
      const update = vi.fn().mockReturnValue({ set });
      const select = vi.fn().mockImplementation(() => ({
        from: (table: unknown) => ({
          where: () => {
            const rows =
              table === sharedSchema.adminPasskeys ? passkeyRows : accountRows;
            return Object.assign(Promise.resolve(rows), {
              limit: () => Promise.resolve(rows),
            });
          },
        }),
      }));
      return {
        db: { update, select } as unknown as ReturnType<typeof makeTestDb>,
        update,
        set,
      };
    };

    const config = parseEnv({
      DATABASE_URL: "postgresql://user:pass@localhost:5432/tailtelier",
      BETTER_AUTH_SECRET: VALID_SECRET,
      BETTER_AUTH_URL: "https://admin.tailtelier.com",
      ADMIN_ALLOWED_EMAILS: "founder@tailtelier.com",
      NODE_ENV: "production",
    });

    // Existing passkey on password-only session -> afterVerification throws FORBIDDEN and does not elevate.
    const existingPk = makeMockDb({ passkeyRows: [{ id: "pk_1" }] });
    const optsExistingPk = buildAuthOptions({ db: existingPk.db, config });
    const passkeyPluginExisting = (optsExistingPk.plugins ?? []).find(
      (p) => p.id === "passkey"
    ) as unknown as {
      options: {
        registration: {
          afterVerification: (arg: { ctx: unknown }) => Promise<void>;
        };
      };
    };

    await expect(
      passkeyPluginExisting.options.registration.afterVerification({
        ctx: {
          context: {
            session: {
              session: { id: "sess_pw", authMethod: "password" },
              user: { id: "u1", twoFactorEnabled: false },
            },
          },
        },
      })
    ).rejects.toMatchObject({ status: "FORBIDDEN" });
    expect(existingPk.update).not.toHaveBeenCalled();

    // Brand-new admin with zero factors -> afterVerification elevates session to "passkey".
    const brandNew = makeMockDb({});
    const optsBrandNew = buildAuthOptions({ db: brandNew.db, config });
    const passkeyPluginBrandNew = (optsBrandNew.plugins ?? []).find(
      (p) => p.id === "passkey"
    ) as unknown as {
      options: {
        registration: {
          afterVerification: (arg: { ctx: unknown }) => Promise<void>;
        };
      };
    };

    await passkeyPluginBrandNew.options.registration.afterVerification({
      ctx: {
        context: {
          session: {
            session: { id: "sess_new_admin", authMethod: "password" },
            user: { id: "u1", twoFactorEnabled: false },
          },
        },
      },
    });
    expect(brandNew.update).toHaveBeenCalledWith(sharedSchema.adminSessions);
    expect(brandNew.set).toHaveBeenCalledWith(
      expect.objectContaining({ authMethod: "passkey" })
    );

    // databaseHooks.session.create.before also rejects replacement session creation on enrollment paths.
    const beforeCreateSession =
      optsExistingPk.databaseHooks!.session!.create!.before!;
    await expect(
      beforeCreateSession(
        {
          id: "s_new",
          userId: "u1",
          token: "tok_new",
          expiresAt: new Date(Date.now() + 60_000),
          createdAt: new Date(),
          updatedAt: new Date(),
        },
        {
          path: "/two-factor/verify-totp",
          context: {
            internalAdapter: {
              findUserById: vi.fn().mockResolvedValue({
                id: "u1",
                email: "founder@tailtelier.com",
              }),
            },
            session: {
              session: { id: "sess_pw", authMethod: "password" },
              user: { id: "u1", twoFactorEnabled: false },
            },
          },
        } as never
      )
    ).rejects.toMatchObject({ status: "FORBIDDEN" });
  });
});

describe("TAIL-55 end-to-end Better Auth HTTP hooks.before enforcement", () => {
  function decodeBase32(input: string): Buffer {
    const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
    const cleaned = input.toUpperCase().replace(/=+$/, "");
    let bits = 0;
    let value = 0;
    const out: number[] = [];
    for (const ch of cleaned) {
      const idx = alphabet.indexOf(ch);
      if (idx === -1) continue;
      value = (value << 5) | idx;
      bits += 5;
      if (bits >= 8) {
        out.push((value >>> (bits - 8)) & 0xff);
        bits -= 8;
      }
    }
    return Buffer.from(out);
  }

  function generateTotpCodeFromUri(totpUri: string): string {
    const secret = new URL(totpUri).searchParams.get("secret");
    if (!secret) throw new Error("Missing secret in totpURI");
    const key = decodeBase32(secret);
    const counter = Math.floor(Date.now() / 1000 / 30);
    const buf = Buffer.alloc(8);
    buf.writeBigUInt64BE(BigInt(counter));
    const hmac = createHmac("sha1", key).update(buf).digest();
    const offset = hmac[hmac.length - 1] & 0x0f;
    const code =
      (((hmac[offset] & 0x7f) << 24) |
        ((hmac[offset + 1] & 0xff) << 16) |
        ((hmac[offset + 2] & 0xff) << 8) |
        (hmac[offset + 3] & 0xff)) %
      1_000_000;
    return String(code).padStart(6, "0");
  }

  function extractCookies(response: Response): Map<string, string> {
    const raw =
      typeof response.headers.getSetCookie === "function"
        ? response.headers.getSetCookie()
        : (response.headers.get("set-cookie")?.split(/,(?=[^;]+=)/) ?? []);
    const map = new Map<string, string>();
    for (const header of raw) {
      const pair = header.split(";")[0]?.trim();
      if (!pair) continue;
      const eqIdx = pair.indexOf("=");
      if (eqIdx === -1) continue;
      const name = pair.slice(0, eqIdx);
      const val = pair.slice(eqIdx + 1);
      if (val === "" || header.includes("Max-Age=0")) {
        map.delete(name);
      } else {
        map.set(name, val);
      }
    }
    return map;
  }

  function formatCookieHeader(cookies: Map<string, string>): string {
    return Array.from(cookies.entries())
      .map(([k, v]) => `${k}=${v}`)
      .join("; ");
  }

  async function createInMemoryAdminAuth(opts?: {
    hasPasskey?: boolean;
    hasGoogleAccount?: boolean;
    twoFactorEnabled?: boolean;
  }) {
    const memDb: Record<string, Array<Record<string, unknown>>> = {
      user: [],
      session: [],
      account: [],
      verification: [],
      twoFactor: [],
      passkey: [],
      rateLimit: [],
    };

    // Bridge our Drizzle `db` helpers (`loadAdminMfaFactors` and `hooks.after`
    // session updates) directly onto the same in-memory tables used by Better Auth.
    const db = {
      select: () => ({
        from: (table: unknown) => ({
          where: () => {
            const rows =
              table === sharedSchema.adminPasskeys
                ? memDb.passkey
                : table === sharedSchema.adminAccounts
                  ? memDb.account
                  : memDb.user;
            return Object.assign(Promise.resolve(rows), {
              limit: (n: number) => Promise.resolve(rows.slice(0, n)),
            });
          },
        }),
      }),
      update: (table: unknown) => ({
        set: (values: Record<string, unknown>) => ({
          where: async () => {
            if (table === sharedSchema.adminSessions && memDb.session.length) {
              const latest = memDb.session[memDb.session.length - 1];
              Object.assign(latest, values);
            }
          },
        }),
      }),
    } as unknown as ReturnType<typeof makeTestDb>;

    const config = parseEnv({
      DATABASE_URL: "postgresql://user:pass@localhost:5432/tailtelier",
      BETTER_AUTH_SECRET: VALID_SECRET,
      BETTER_AUTH_URL: "http://localhost:4322",
      ADMIN_ALLOWED_EMAILS: "founder@tailtelier.com",
      NODE_ENV: "development",
    });

    const baseOptions = buildAuthOptions({ db, config });
    const auth = betterAuth({
      ...baseOptions,
      database: memoryAdapter(memDb),
      rateLimit: { enabled: false },
    });

    const ctx = await auth.$context;
    const password = "SuperSecureAdminPassword!2026";
    const passwordHash = await ctx.password.hash(password);
    const now = new Date();
    const userId = "user_founder";

    memDb.user.push({
      id: userId,
      name: "Studio Founder",
      email: "founder@tailtelier.com",
      emailVerified: true,
      image: null,
      twoFactorEnabled: Boolean(opts?.twoFactorEnabled),
      createdAt: now,
      updatedAt: now,
    });
    memDb.account.push({
      id: "acc_cred",
      accountId: userId,
      providerId: "credential",
      userId,
      password: passwordHash,
      createdAt: now,
      updatedAt: now,
    });
    if (opts?.hasGoogleAccount) {
      memDb.account.push({
        id: "acc_google",
        accountId: "google_sub_123",
        providerId: "google",
        userId,
        createdAt: now,
        updatedAt: now,
      });
    }
    if (opts?.hasPasskey) {
      memDb.passkey.push({
        id: "pk_existing",
        name: "MacBook Touch ID",
        publicKey: "cHVibGljX2tleQ==",
        userId,
        credentialID: "cred_existing_1",
        counter: 1,
        deviceType: "multiDevice",
        backedUp: true,
        transports: "internal",
        createdAt: now,
      });
    }

    const callAuth = (
      method: "GET" | "POST",
      path: string,
      cookies?: Map<string, string>,
      body?: Record<string, unknown>
    ) => {
      const headers = new Headers();
      if (cookies && cookies.size > 0) {
        headers.set("cookie", formatCookieHeader(cookies));
      }
      if (body !== undefined) {
        headers.set("content-type", "application/json");
      }
      return auth.handler(
        new Request(`http://localhost:4322/api/auth${path}`, {
          method,
          headers,
          ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
        })
      );
    };

    return { auth, memDb, password, callAuth };
  }

  it("blocks a password-only session with an existing passkey across restricted /api/auth/* routes via real Better Auth HTTP dispatch", async () => {
    const { memDb, password, callAuth } = await createInMemoryAdminAuth({
      hasPasskey: true,
    });

    const signInRes = await callAuth("POST", "/sign-in/email", undefined, {
      email: "founder@tailtelier.com",
      password,
    });
    expect(signInRes.status).toBe(200);
    const cookies = extractCookies(signInRes);
    expect(cookies.has("tailtelier_admin.session_token")).toBe(true);
    expect(memDb.session[0]?.authMethod).toBe("password");

    // Factor enrollment & escalation routes must all return 403 Forbidden.
    expect(
      (await callAuth("GET", "/passkey/generate-register-options", cookies))
        .status
    ).toBe(403);
    expect(
      (
        await callAuth("POST", "/passkey/verify-registration", cookies, {
          response: {},
        })
      ).status
    ).toBe(403);
    expect(
      (
        await callAuth("POST", "/two-factor/enable", cookies, {
          password,
        })
      ).status
    ).toBe(403);
    expect(
      (
        await callAuth("POST", "/two-factor/verify-totp", cookies, {
          code: "123456",
        })
      ).status
    ).toBe(403);

    // Account & session management routes must all return 403 Forbidden.
    expect(
      (
        await callAuth("POST", "/passkey/delete-passkey", cookies, {
          id: "pk_existing",
        })
      ).status
    ).toBe(403);
    expect(
      (
        await callAuth("POST", "/passkey/update-passkey", cookies, {
          id: "pk_existing",
          name: "Renamed",
        })
      ).status
    ).toBe(403);
    expect(
      (await callAuth("GET", "/passkey/list-user-passkeys", cookies)).status
    ).toBe(403);
    expect((await callAuth("GET", "/list-sessions", cookies)).status).toBe(403);
    expect(
      (
        await callAuth("POST", "/revoke-session", cookies, {
          token: String(memDb.session[0]?.token),
        })
      ).status
    ).toBe(403);
    expect(
      (await callAuth("POST", "/revoke-other-sessions", cookies, {})).status
    ).toBe(403);
    expect(
      (await callAuth("POST", "/revoke-sessions", cookies, {})).status
    ).toBe(403);
    expect(
      (
        await callAuth("POST", "/change-password", cookies, {
          currentPassword: password,
          newPassword: "AttackerNewPassword!2026",
        })
      ).status
    ).toBe(403);
    expect(
      (
        await callAuth("POST", "/update-user", cookies, {
          name: "Attacker",
        })
      ).status
    ).toBe(403);
    expect(
      (
        await callAuth("POST", "/unlink-account", cookies, {
          providerId: "google",
        })
      ).status
    ).toBe(403);
    expect(
      (await callAuth("POST", "/two-factor/disable", cookies, { password }))
        .status
    ).toBe(403);
    expect(
      (
        await callAuth("POST", "/two-factor/generate-backup-codes", cookies, {
          password,
        })
      ).status
    ).toBe(403);
    expect(
      (
        await callAuth("POST", "/two-factor/get-totp-uri", cookies, {
          password,
        })
      ).status
    ).toBe(403);

    // Allowed routes for verifying existing passkey or signing out still work.
    expect((await callAuth("GET", "/get-session", cookies)).status).toBe(200);
    expect(
      (await callAuth("GET", "/passkey/generate-authenticate-options", cookies))
        .status
    ).toBe(200);
    expect((await callAuth("POST", "/sign-out", cookies, {})).status).toBe(200);
  });

  it("blocks a password-only session with an existing Google account from enrolling passkeys or TOTP", async () => {
    const { password, callAuth } = await createInMemoryAdminAuth({
      hasGoogleAccount: true,
    });

    const signInRes = await callAuth("POST", "/sign-in/email", undefined, {
      email: "founder@tailtelier.com",
      password,
    });
    expect(signInRes.status).toBe(200);
    const cookies = extractCookies(signInRes);

    expect(
      (await callAuth("GET", "/passkey/generate-register-options", cookies))
        .status
    ).toBe(403);
    expect(
      (await callAuth("POST", "/two-factor/enable", cookies, { password }))
        .status
    ).toBe(403);
    expect(
      (
        await callAuth("POST", "/two-factor/verify-totp", cookies, {
          code: "123456",
        })
      ).status
    ).toBe(403);
    expect((await callAuth("GET", "/list-sessions", cookies)).status).toBe(403);
  });

  it("allows a brand-new admin with zero MFA factors to enroll TOTP or passkey while blocking session/password management, and preserves legitimate TOTP sign-in", async () => {
    const { memDb, password, callAuth } = await createInMemoryAdminAuth();

    // 1. Brand-new admin signs in with password.
    const signInRes = await callAuth("POST", "/sign-in/email", undefined, {
      email: "founder@tailtelier.com",
      password,
    });
    expect(signInRes.status).toBe(200);
    const onboardingCookies = extractCookies(signInRes);

    // Blocked from session/password management before MFA enrollment.
    expect(
      (await callAuth("GET", "/list-sessions", onboardingCookies)).status
    ).toBe(403);
    expect(
      (await callAuth("POST", "/revoke-other-sessions", onboardingCookies, {}))
        .status
    ).toBe(403);
    expect(
      (
        await callAuth("POST", "/change-password", onboardingCookies, {
          currentPassword: password,
          newPassword: "RotatedPassword!2026",
        })
      ).status
    ).toBe(403);

    // Allowed to initiate passkey registration on first-time onboarding.
    expect(
      (
        await callAuth(
          "GET",
          "/passkey/generate-register-options",
          onboardingCookies
        )
      ).status
    ).toBe(200);

    // Allowed to enroll and verify TOTP on first-time onboarding.
    const enableRes = await callAuth(
      "POST",
      "/two-factor/enable",
      onboardingCookies,
      { password }
    );
    expect(enableRes.status).toBe(200);
    const { totpURI, backupCodes } = (await enableRes.json()) as {
      totpURI: string;
      backupCodes: string[];
    };
    expect(totpURI).toContain("otpauth://totp/");
    expect(backupCodes.length).toBeGreaterThan(0);

    // An un-MFA'd onboarding session must still be blocked from /verify-backup-code.
    expect(
      (
        await callAuth("POST", "/two-factor/verify-backup-code", onboardingCookies, {
          code: backupCodes[0],
          trustDevice: false,
        })
      ).status
    ).toBe(403);

    const code = generateTotpCodeFromUri(totpURI);
    const verifyEnrollRes = await callAuth(
      "POST",
      "/two-factor/verify-totp",
      onboardingCookies,
      { code, trustDevice: false }
    );
    expect(verifyEnrollRes.status).toBe(200);
    const elevatedCookies = new Map([
      ...onboardingCookies,
      ...extractCookies(verifyEnrollRes),
    ]);
    expect(memDb.user[0]?.twoFactorEnabled).toBe(true);

    // Now that MFA is verified, /list-sessions succeeds.
    expect(
      (await callAuth("GET", "/list-sessions", elevatedCookies)).status
    ).toBe(200);

    // 2. Legitimate TOTP sign-in flow (no active session cookie, only two_factor challenge cookie).
    const secondSignIn = await callAuth("POST", "/sign-in/email", undefined, {
      email: "founder@tailtelier.com",
      password,
    });
    expect(secondSignIn.status).toBe(200);
    const secondPayload = (await secondSignIn.json()) as {
      twoFactorRedirect?: boolean;
    };
    expect(secondPayload.twoFactorRedirect).toBe(true);
    const twoFactorCookies = extractCookies(secondSignIn);
    expect(twoFactorCookies.has("tailtelier_admin.session_token")).toBe(false);

    const signInTotpRes = await callAuth(
      "POST",
      "/two-factor/verify-totp",
      twoFactorCookies,
      { code: generateTotpCodeFromUri(totpURI), trustDevice: false }
    );
    expect(signInTotpRes.status).toBe(200);
    const verifiedSignInCookies = extractCookies(signInTotpRes);
    expect(verifiedSignInCookies.has("tailtelier_admin.session_token")).toBe(
      true
    );

    // Newly signed-in TOTP session has full access to /list-sessions.
    expect(
      (await callAuth("GET", "/list-sessions", verifiedSignInCookies)).status
    ).toBe(200);

    // 3. Legitimate backup-code sign-in flow (no active session cookie, only two_factor challenge cookie).
    const thirdSignIn = await callAuth("POST", "/sign-in/email", undefined, {
      email: "founder@tailtelier.com",
      password,
    });
    expect(thirdSignIn.status).toBe(200);
    const backupChallengeCookies = extractCookies(thirdSignIn);
    expect(backupChallengeCookies.has("tailtelier_admin.session_token")).toBe(
      false
    );

    const signInBackupRes = await callAuth(
      "POST",
      "/two-factor/verify-backup-code",
      backupChallengeCookies,
      { code: backupCodes[0], trustDevice: false }
    );
    expect(signInBackupRes.status).toBe(200);
    const verifiedBackupCookies = extractCookies(signInBackupRes);
    expect(verifiedBackupCookies.has("tailtelier_admin.session_token")).toBe(
      true
    );
    expect(
      (await callAuth("GET", "/list-sessions", verifiedBackupCookies)).status
    ).toBe(200);
  });
});
