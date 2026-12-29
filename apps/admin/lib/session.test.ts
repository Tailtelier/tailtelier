import { describe, it, expect, vi, beforeEach } from "vitest";

const mocks = vi.hoisted(() => ({
  env: {
    DATABASE_URL: "postgresql://user:pass@host/db" as string | undefined,
    BETTER_AUTH_SECRET: "a1b2c3d4e5f6g7h8i9j0k1l2m3n4o5p6" as
      | string
      | undefined,
    ADMIN_ALLOWED_EMAILS: ["founder@tailtelier.com"] as string[],
  },
  getSession: vi.fn(),
  passkeyRows: [] as Array<{ id: string }>,
  accountRows: [] as Array<{ providerId: string }>,
}));

vi.mock("@/lib/env", () => ({
  env: mocks.env,
  isAdminAuthConfigured: (e = mocks.env) =>
    Boolean(e.DATABASE_URL && e.BETTER_AUTH_SECRET),
}));

vi.mock("@/lib/auth", () => ({
  getAuthOrNull: () =>
    mocks.env.DATABASE_URL && mocks.env.BETTER_AUTH_SECRET
      ? { api: { getSession: mocks.getSession } }
      : null,
}));

vi.mock("@tailtelier/shared/db", () => ({
  getDb: () => ({
    select: () => ({
      from: (table: { _?: unknown }) => ({
        where: () => {
          // Distinguish passkey query (calls `.limit(1)`) from accounts query.
          const accountPromise = Promise.resolve(mocks.accountRows);
          return Object.assign(accountPromise, {
            limit: () => Promise.resolve(mocks.passkeyRows),
          });
        },
        _table: table,
      }),
    }),
  }),
}));

import { evaluateAdminMfa, getAdminSession } from "@/lib/session";

beforeEach(() => {
  mocks.env.DATABASE_URL = "postgresql://user:pass@host/db";
  mocks.env.BETTER_AUTH_SECRET = "a1b2c3d4e5f6g7h8i9j0k1l2m3n4o5p6";
  mocks.env.ADMIN_ALLOWED_EMAILS = ["founder@tailtelier.com"];
  mocks.getSession.mockReset();
  mocks.passkeyRows = [];
  mocks.accountRows = [{ providerId: "credential" }];
});

describe("evaluateAdminMfa", () => {
  it("allows TOTP-verified sessions when twoFactorEnabled is true", () => {
    expect(
      evaluateAdminMfa({
        twoFactorEnabled: true,
        authMethod: "totp",
        hasPasskey: false,
        hasGoogleAccount: false,
      })
    ).toEqual({ ok: true, mfaMethod: "totp" });

    expect(
      evaluateAdminMfa({
        twoFactorEnabled: true,
        authMethod: "backup_code",
        hasPasskey: false,
        hasGoogleAccount: false,
      })
    ).toEqual({ ok: true, mfaMethod: "backup_code" });
  });

  it("allows passkey sessions when a registered passkey exists", () => {
    expect(
      evaluateAdminMfa({
        twoFactorEnabled: false,
        authMethod: "passkey",
        hasPasskey: true,
        hasGoogleAccount: false,
      })
    ).toEqual({ ok: true, mfaMethod: "passkey" });
  });

  it("rejects passkey sessions if the user removed all passkeys and has no TOTP", () => {
    expect(
      evaluateAdminMfa({
        twoFactorEnabled: false,
        authMethod: "passkey",
        hasPasskey: false,
        hasGoogleAccount: false,
      })
    ).toEqual({ ok: false });
  });

  it("allows Google OAuth sessions when backed by a Google account", () => {
    expect(
      evaluateAdminMfa({
        twoFactorEnabled: false,
        authMethod: "google",
        hasPasskey: false,
        hasGoogleAccount: true,
      })
    ).toEqual({ ok: true, mfaMethod: "google" });
  });

  it("NEVER allows password-only sessions, even if the user has a passkey enrolled", () => {
    expect(
      evaluateAdminMfa({
        twoFactorEnabled: false,
        authMethod: "password",
        hasPasskey: true,
        hasGoogleAccount: true,
      })
    ).toEqual({ ok: false });

    expect(
      evaluateAdminMfa({
        twoFactorEnabled: true,
        authMethod: "password",
        hasPasskey: true,
        hasGoogleAccount: false,
      })
    ).toEqual({ ok: false });
  });

  it("rejects sessions with no MFA enrolled", () => {
    expect(
      evaluateAdminMfa({
        twoFactorEnabled: false,
        authMethod: null,
        hasPasskey: false,
        hasGoogleAccount: false,
      })
    ).toEqual({ ok: false });
  });

  it("enforces an explicit allowlist and rejects null, undefined, or unknown authMethod even when twoFactorEnabled is true", () => {
    for (const authMethod of [null, undefined, "", "unknown", "magic_link"]) {
      expect(
        evaluateAdminMfa({
          twoFactorEnabled: true,
          authMethod,
          hasPasskey: true,
          hasGoogleAccount: true,
        })
      ).toEqual({ ok: false });
    }

    // Passkey/Google authMethod must not fall back to TOTP when the underlying
    // factor was removed.
    expect(
      evaluateAdminMfa({
        twoFactorEnabled: true,
        authMethod: "passkey",
        hasPasskey: false,
        hasGoogleAccount: false,
      })
    ).toEqual({ ok: false });

    expect(
      evaluateAdminMfa({
        twoFactorEnabled: true,
        authMethod: "google",
        hasPasskey: false,
        hasGoogleAccount: false,
      })
    ).toEqual({ ok: false });

    // TOTP/backup_code authMethod requires twoFactorEnabled === true.
    expect(
      evaluateAdminMfa({
        twoFactorEnabled: false,
        authMethod: "totp",
        hasPasskey: false,
        hasGoogleAccount: false,
      })
    ).toEqual({ ok: false });

    expect(
      evaluateAdminMfa({
        twoFactorEnabled: false,
        authMethod: "backup_code",
        hasPasskey: false,
        hasGoogleAccount: false,
      })
    ).toEqual({ ok: false });
  });
});

describe("getAdminSession", () => {
  it("returns unconfigured when DATABASE_URL or BETTER_AUTH_SECRET is unset", async () => {
    mocks.env.BETTER_AUTH_SECRET = undefined;
    expect(await getAdminSession(new Headers())).toEqual({
      status: "unconfigured",
    });
    expect(mocks.getSession).not.toHaveBeenCalled();
  });

  it("returns unauthenticated when Postgres session is absent or revoked", async () => {
    mocks.getSession.mockResolvedValue(null);
    expect(await getAdminSession(new Headers())).toEqual({
      status: "unauthenticated",
    });
  });

  it("immediately returns forbidden when user email is removed from ADMIN_ALLOWED_EMAILS", async () => {
    mocks.env.ADMIN_ALLOWED_EMAILS = ["other@tailtelier.com"];
    mocks.getSession.mockResolvedValue({
      user: {
        id: "u1",
        email: "founder@tailtelier.com",
        name: "Founder",
        twoFactorEnabled: true,
      },
      session: {
        id: "s1",
        token: "tok",
        expiresAt: new Date(Date.now() + 60_000),
        authMethod: "totp",
      },
    });

    expect(await getAdminSession(new Headers())).toEqual({
      status: "forbidden",
      email: "founder@tailtelier.com",
    });
  });

  it("returns mfa_required for an allowlisted password user without MFA", async () => {
    mocks.getSession.mockResolvedValue({
      user: {
        id: "u1",
        email: "founder@tailtelier.com",
        name: "Founder",
        twoFactorEnabled: false,
      },
      session: {
        id: "s1",
        token: "tok",
        expiresAt: new Date(Date.now() + 60_000),
        authMethod: "password",
      },
    });

    const result = await getAdminSession(new Headers());
    expect(result.status).toBe("mfa_required");
    if (result.status === "mfa_required") {
      expect(result.user.email).toBe("founder@tailtelier.com");
      expect(result.hasPasskey).toBe(false);
      expect(result.hasCredentialAccount).toBe(true);
    }
  });

  it("returns authenticated for a TOTP 2FA verified allowlisted user", async () => {
    mocks.getSession.mockResolvedValue({
      user: {
        id: "u1",
        email: "founder@tailtelier.com",
        name: "Founder",
        twoFactorEnabled: true,
      },
      session: {
        id: "s1",
        token: "tok",
        expiresAt: new Date(Date.now() + 60_000),
        authMethod: "totp",
      },
    });

    const result = await getAdminSession(new Headers());
    expect(result.status).toBe("authenticated");
    if (result.status === "authenticated") {
      expect(result.mfaMethod).toBe("totp");
      expect(result.user.email).toBe("founder@tailtelier.com");
    }
  });

  it("returns authenticated for a WebAuthn passkey session", async () => {
    mocks.passkeyRows = [{ id: "pk1" }];
    mocks.getSession.mockResolvedValue({
      user: {
        id: "u1",
        email: "founder@tailtelier.com",
        name: "Founder",
        twoFactorEnabled: false,
      },
      session: {
        id: "s1",
        token: "tok",
        expiresAt: new Date(Date.now() + 60_000),
        authMethod: "passkey",
      },
    });

    const result = await getAdminSession(new Headers());
    expect(result.status).toBe("authenticated");
    if (result.status === "authenticated") {
      expect(result.mfaMethod).toBe("passkey");
      expect(result.hasPasskey).toBe(true);
    }
  });

  it("returns authenticated for an allowlisted Google OAuth session", async () => {
    mocks.accountRows = [{ providerId: "google" }];
    mocks.getSession.mockResolvedValue({
      user: {
        id: "u1",
        email: "founder@tailtelier.com",
        name: "Founder",
        twoFactorEnabled: false,
      },
      session: {
        id: "s1",
        token: "tok",
        expiresAt: new Date(Date.now() + 60_000),
        authMethod: "google",
      },
    });

    const result = await getAdminSession(new Headers());
    expect(result.status).toBe("authenticated");
    if (result.status === "authenticated") {
      expect(result.mfaMethod).toBe("google");
      expect(result.hasGoogleAccount).toBe(true);
    }
  });
});
