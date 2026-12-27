import { describe, it, expect, vi, beforeEach } from "vitest";

const mocks = vi.hoisted(() => ({
  env: {
    ORDER_ACCESS_SECRET: undefined as string | undefined,
    DATABASE_URL: undefined as string | undefined,
    NODE_ENV: "test" as string | undefined,
  },
}));

vi.mock("@/lib/env", () => ({ env: mocks.env }));

import {
  ORDER_ACCESS_TTL_MS,
  createOrderAccess,
  isSecureOrderCookie,
  orderAccessCookieOptions,
  orderAccessSecret,
  verifyOrderAccess,
} from "@/lib/orders/access";

const ORDER = "a1b2c3d4-1111-2222-3333-444455556666";
const OTHER = "ffffffff-0000-0000-0000-000000000000";
const SECRET = "order-access-test-secret-with-at-least-32-chars";
const NOW = 1_700_000_000_000;

beforeEach(() => {
  mocks.env.ORDER_ACCESS_SECRET = SECRET;
  mocks.env.DATABASE_URL = "postgres://user:pass@host/db";
  mocks.env.NODE_ENV = "test";
});

describe("orderAccessSecret", () => {
  it("returns ORDER_ACCESS_SECRET when configured", () => {
    expect(orderAccessSecret()).toBe(SECRET);
  });

  it("returns null when ORDER_ACCESS_SECRET is unset even if DATABASE_URL is configured", () => {
    mocks.env.ORDER_ACCESS_SECRET = undefined;
    mocks.env.DATABASE_URL = "postgres://user:pass@host/db";
    expect(orderAccessSecret()).toBeNull();
  });
});

describe("isSecureOrderCookie / orderAccessCookieOptions", () => {
  it("always sets secure: true in production regardless of x-forwarded-proto", () => {
    expect(isSecureOrderCookie(null, "production")).toBe(true);
    expect(isSecureOrderCookie(undefined, "production")).toBe(true);
    expect(isSecureOrderCookie("http", "production")).toBe(true);
    expect(isSecureOrderCookie("http, https", "production")).toBe(true);
    expect(isSecureOrderCookie("https", "production")).toBe(true);

    mocks.env.NODE_ENV = "production";
    expect(orderAccessCookieOptions(null)).toEqual({
      httpOnly: true,
      sameSite: "lax",
      secure: true,
      path: "/",
      maxAge: Math.floor(ORDER_ACCESS_TTL_MS / 1000),
    });
  });

  it("defaults to secure: false outside production unless x-forwarded-proto starts with https", () => {
    expect(isSecureOrderCookie(null, "development")).toBe(false);
    expect(isSecureOrderCookie("http", "development")).toBe(false);
    expect(isSecureOrderCookie("http, https", "development")).toBe(false);
    expect(isSecureOrderCookie("https", "development")).toBe(true);
    expect(isSecureOrderCookie("HTTPS", "development")).toBe(true);
    expect(isSecureOrderCookie("https, http", "development")).toBe(true);

    mocks.env.NODE_ENV = "development";
    expect(orderAccessCookieOptions(null).secure).toBe(false);
    expect(orderAccessCookieOptions("https").secure).toBe(true);
  });
});

describe("order access cookie", () => {
  it("verifies a freshly minted token for the same order", async () => {
    const token = await createOrderAccess(ORDER, SECRET, NOW);
    expect(await verifyOrderAccess(token, ORDER, SECRET, NOW + 1000)).toBe(true);
  });

  it("rejects a token for a different order (scoped to one order)", async () => {
    const token = await createOrderAccess(ORDER, SECRET, NOW);
    expect(await verifyOrderAccess(token, OTHER, SECRET, NOW + 1000)).toBe(false);
  });

  it("rejects an expired token", async () => {
    const token = await createOrderAccess(ORDER, SECRET, NOW);
    const wayLater = NOW + 31 * 24 * 60 * 60 * 1000;
    expect(await verifyOrderAccess(token, ORDER, SECRET, wayLater)).toBe(false);
  });

  it("rejects a token signed with a different secret", async () => {
    const token = await createOrderAccess(ORDER, SECRET, NOW);
    expect(
      await verifyOrderAccess(token, ORDER, "another-secret", NOW + 1000)
    ).toBe(false);
  });

  it("rejects a tampered signature and malformed input", async () => {
    const token = await createOrderAccess(ORDER, SECRET, NOW);
    expect(
      await verifyOrderAccess(token + "x", ORDER, SECRET, NOW + 1000)
    ).toBe(false);
    expect(await verifyOrderAccess(undefined, ORDER, SECRET, NOW)).toBe(false);
    expect(await verifyOrderAccess("not.a.validtoken", ORDER, SECRET, NOW)).toBe(
      false
    );
    expect(await verifyOrderAccess("only-one-part", ORDER, SECRET, NOW)).toBe(
      false
    );
  });
});
