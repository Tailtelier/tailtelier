import { describe, it, expect, vi, beforeEach } from "vitest";
import { TRPCError } from "@trpc/server";
import type { AdminSessionResult } from "@/lib/session";

const mocks = vi.hoisted(() => ({
  requireAdminSession: vi.fn<() => Promise<AdminSessionResult>>(),
  listOrders: vi.fn(),
}));

vi.mock("@/lib/session", () => ({
  requireAdminSession: mocks.requireAdminSession,
}));

vi.mock("@tailtelier/shared/db/orders", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("@tailtelier/shared/db/orders")>();
  return {
    ...actual,
    listOrders: mocks.listOrders,
  };
});

import { appRouter } from "@/lib/trpc/root";
import { trackingUrlSchema } from "@/lib/trpc/routers/admin";

beforeEach(() => {
  mocks.requireAdminSession.mockReset();
  mocks.listOrders.mockReset();
  mocks.listOrders.mockResolvedValue({ orders: [], total: 0 });
});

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

describe("adminProcedure MFA & session enforcement", () => {
  const caller = () => appRouter.createCaller({ headers: new Headers() });

  it("rejects with PRECONDITION_FAILED when auth is unconfigured", async () => {
    mocks.requireAdminSession.mockResolvedValue({ status: "unconfigured" });
    await expect(caller().admin.listOrders()).rejects.toMatchObject({
      code: "PRECONDITION_FAILED",
      message: "Admin authentication is not configured.",
    } satisfies Partial<TRPCError>);
    expect(mocks.listOrders).not.toHaveBeenCalled();
  });

  it("rejects with UNAUTHORIZED when session is missing or revoked", async () => {
    mocks.requireAdminSession.mockResolvedValue({ status: "unauthenticated" });
    await expect(caller().admin.listOrders()).rejects.toMatchObject({
      code: "UNAUTHORIZED",
      message: "Admin sign-in required.",
    } satisfies Partial<TRPCError>);
    expect(mocks.listOrders).not.toHaveBeenCalled();
  });

  it("rejects with FORBIDDEN when email was removed from ADMIN_ALLOWED_EMAILS", async () => {
    mocks.requireAdminSession.mockResolvedValue({
      status: "forbidden",
      email: "revoked@tailtelier.com",
    });
    await expect(caller().admin.listOrders()).rejects.toMatchObject({
      code: "FORBIDDEN",
    } satisfies Partial<TRPCError>);
    expect(mocks.listOrders).not.toHaveBeenCalled();
  });

  it("rejects with FORBIDDEN ('MFA enrollment required.') when MFA is not completed", async () => {
    mocks.requireAdminSession.mockResolvedValue({
      status: "mfa_required",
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
      hasPasskey: false,
      hasGoogleAccount: false,
      hasCredentialAccount: true,
    });

    await expect(caller().admin.listOrders()).rejects.toMatchObject({
      code: "FORBIDDEN",
      message: "MFA enrollment required.",
    } satisfies Partial<TRPCError>);
    expect(mocks.listOrders).not.toHaveBeenCalled();
  });

  it("allows calls when the session is allowlisted and MFA-verified", async () => {
    mocks.requireAdminSession.mockResolvedValue({
      status: "authenticated",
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
      mfaMethod: "totp",
      hasPasskey: false,
      hasGoogleAccount: false,
      hasCredentialAccount: true,
    });

    const result = await caller().admin.listOrders();
    expect(result).toMatchObject({ orders: [], total: 0 });
    expect(mocks.listOrders).toHaveBeenCalledTimes(1);
  });
});
