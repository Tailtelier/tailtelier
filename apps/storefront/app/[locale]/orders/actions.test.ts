import { describe, it, expect, vi, beforeEach } from "vitest";

const mocks = vi.hoisted(() => ({
  env: {
    ORDER_ACCESS_SECRET:
      "order-access-test-secret-with-at-least-32-chars" as string | undefined,
    DATABASE_URL: "postgres://user:pass@host/db" as string | undefined,
    NODE_ENV: "production" as string | undefined,
  },
  cookieSet: vi.fn(),
  headersGet: vi.fn(),
  redirect: vi.fn((arg: unknown) => {
    throw new RedirectSignal(arg);
  }),
  getOrderByPublicRef: vi.fn(),
  getOrderBySessionId: vi.fn(),
}));

class RedirectSignal extends Error {
  constructor(public readonly target: unknown) {
    super("NEXT_REDIRECT");
  }
}

vi.mock("@/lib/env", () => ({ env: mocks.env }));
vi.mock("next/headers", () => ({
  cookies: vi.fn(async () => ({ set: mocks.cookieSet })),
  headers: vi.fn(async () => ({ get: mocks.headersGet })),
}));
vi.mock("@/i18n/navigation", () => ({
  redirect: mocks.redirect,
}));
vi.mock("@tailtelier/shared/db/orders", () => ({
  getOrderByPublicRef: mocks.getOrderByPublicRef,
  getOrderBySessionId: mocks.getOrderBySessionId,
}));

import {
  ORDER_ACCESS_TTL_MS,
  ORDER_COOKIE,
  verifyOrderAccess,
} from "@/lib/orders/access";
import {
  openOrderFromCheckout,
  requestOrderAccess,
} from "@/app/[locale]/orders/actions";

const SECRET = "order-access-test-secret-with-at-least-32-chars";
const DB_URL = "postgres://user:pass@host/db";
const ORDER = {
  id: "a1b2c3d4-1111-2222-3333-444455556666",
  orderNumber: "TT-7K3P9",
  email: "customer@example.com",
};

function makeFormData(entries: Record<string, string>): FormData {
  const fd = new FormData();
  for (const [k, v] of Object.entries(entries)) {
    fd.set(k, v);
  }
  return fd;
}

beforeEach(() => {
  mocks.env.ORDER_ACCESS_SECRET = SECRET;
  mocks.env.DATABASE_URL = DB_URL;
  mocks.env.NODE_ENV = "production";
  mocks.cookieSet.mockReset();
  mocks.headersGet.mockReset();
  mocks.headersGet.mockReturnValue(null);
  mocks.redirect.mockClear();
  mocks.getOrderByPublicRef.mockReset();
  mocks.getOrderBySessionId.mockReset();
  mocks.getOrderByPublicRef.mockResolvedValue(ORDER);
  mocks.getOrderBySessionId.mockResolvedValue(ORDER);
});

describe("requestOrderAccess", () => {
  it("mints a secure cookie signed with ORDER_ACCESS_SECRET in production even without x-forwarded-proto", async () => {
    mocks.headersGet.mockReturnValue("http");

    await expect(
      requestOrderAccess(
        null,
        makeFormData({
          locale: "en",
          ref: ORDER.orderNumber,
          email: "Customer@Example.com",
        })
      )
    ).rejects.toBeInstanceOf(RedirectSignal);

    expect(mocks.cookieSet).toHaveBeenCalledTimes(1);
    const [name, token, options] = mocks.cookieSet.mock.calls[0];
    expect(name).toBe(ORDER_COOKIE);
    expect(options).toEqual({
      httpOnly: true,
      sameSite: "lax",
      secure: true,
      path: "/",
      maxAge: Math.floor(ORDER_ACCESS_TTL_MS / 1000),
    });
    expect(
      await verifyOrderAccess(token, ORDER.id, SECRET, Date.now())
    ).toBe(true);
    expect(
      await verifyOrderAccess(token, ORDER.id, DB_URL, Date.now())
    ).toBe(false);
    expect(mocks.headersGet).not.toHaveBeenCalled();
    expect(mocks.redirect).toHaveBeenCalledWith({
      href: `/orders/${ORDER.orderNumber}`,
      locale: "en",
    });
  });

  it("uses x-forwarded-proto outside production (false on plain http, true on https)", async () => {
    mocks.env.NODE_ENV = "development";
    mocks.headersGet.mockReturnValue(null);

    await expect(
      requestOrderAccess(
        null,
        makeFormData({
          locale: "en",
          ref: ORDER.orderNumber,
          email: ORDER.email,
        })
      )
    ).rejects.toBeInstanceOf(RedirectSignal);
    expect(mocks.cookieSet.mock.calls[0]?.[2]?.secure).toBe(false);

    mocks.cookieSet.mockReset();
    mocks.headersGet.mockReturnValue("https");

    await expect(
      requestOrderAccess(
        null,
        makeFormData({
          locale: "en",
          ref: ORDER.orderNumber,
          email: ORDER.email,
        })
      )
    ).rejects.toBeInstanceOf(RedirectSignal);
    expect(mocks.cookieSet.mock.calls[0]?.[2]?.secure).toBe(true);
  });

  it("fails closed when ORDER_ACCESS_SECRET is unset even if DATABASE_URL is configured", async () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    mocks.env.ORDER_ACCESS_SECRET = undefined;
    mocks.env.DATABASE_URL = DB_URL;

    const result = await requestOrderAccess(
      null,
      makeFormData({
        locale: "en",
        ref: ORDER.orderNumber,
        email: ORDER.email,
      })
    );

    expect(result).toEqual({ error: "mismatch" });
    expect(mocks.getOrderByPublicRef).not.toHaveBeenCalled();
    expect(mocks.cookieSet).not.toHaveBeenCalled();
    expect(errorSpy).toHaveBeenCalledWith(
      expect.stringContaining("ORDER_ACCESS_SECRET")
    );
    errorSpy.mockRestore();
  });
});

describe("openOrderFromCheckout", () => {
  it("sets a secure cookie signed with ORDER_ACCESS_SECRET in production regardless of x-forwarded-proto", async () => {
    mocks.headersGet.mockReturnValue(null);

    await expect(
      openOrderFromCheckout(
        makeFormData({ locale: "es", session_id: "cs_test_123" })
      )
    ).rejects.toBeInstanceOf(RedirectSignal);

    expect(mocks.cookieSet).toHaveBeenCalledTimes(1);
    const [name, token, options] = mocks.cookieSet.mock.calls[0];
    expect(name).toBe(ORDER_COOKIE);
    expect(options.secure).toBe(true);
    expect(options.httpOnly).toBe(true);
    expect(options.sameSite).toBe("lax");
    expect(
      await verifyOrderAccess(token, ORDER.id, SECRET, Date.now())
    ).toBe(true);
    expect(mocks.redirect).toHaveBeenCalledWith({
      href: `/orders/${ORDER.orderNumber}`,
      locale: "es",
    });
  });

  it("redirects to /orders and logs when ORDER_ACCESS_SECRET is unset (even without DATABASE_URL)", async () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    mocks.env.ORDER_ACCESS_SECRET = undefined;
    mocks.env.DATABASE_URL = undefined;

    await expect(
      openOrderFromCheckout(
        makeFormData({ locale: "en", session_id: "cs_test_123" })
      )
    ).rejects.toBeInstanceOf(RedirectSignal);

    expect(mocks.getOrderBySessionId).not.toHaveBeenCalled();
    expect(mocks.cookieSet).not.toHaveBeenCalled();
    expect(mocks.redirect).toHaveBeenCalledWith({
      href: "/orders",
      locale: "en",
    });
    expect(errorSpy).toHaveBeenCalledWith(
      expect.stringContaining("ORDER_ACCESS_SECRET")
    );
    errorSpy.mockRestore();
  });
});
