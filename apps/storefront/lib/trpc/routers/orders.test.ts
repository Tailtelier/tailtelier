import { describe, it, expect, vi, beforeEach } from "vitest";
import { TRPCError } from "@trpc/server";

const mocks = vi.hoisted(() => ({
  env: {
    ORDER_ACCESS_SECRET:
      "order-access-test-secret-with-at-least-32-chars" as string | undefined,
    DATABASE_URL: "postgres://user:pass@host/db" as string | undefined,
  },
  getOrderById: vi.fn(),
  confirmOrder: vi.fn(),
  getMessagesForOrder: vi.fn(),
  createMessage: vi.fn(),
}));

vi.mock("@/lib/env", () => ({ env: mocks.env }));
vi.mock("@tailtelier/shared/db/orders", () => ({
  getOrderById: mocks.getOrderById,
  confirmOrder: mocks.confirmOrder,
}));
vi.mock("@tailtelier/shared/db/messages", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("@tailtelier/shared/db/messages")>();
  return {
    ...actual,
    getMessagesForOrder: mocks.getMessagesForOrder,
    createMessage: mocks.createMessage,
  };
});

import {
  ORDER_ACCESS_TTL_MS,
  ORDER_COOKIE,
  createOrderAccess,
} from "@/lib/orders/access";
import { ordersRouter } from "@/lib/trpc/routers/orders";

const SECRET = "order-access-test-secret-with-at-least-32-chars";
const DB_URL = "postgres://user:pass@host/db";
const ORDER_ID = "a1b2c3d4-1111-2222-3333-444455556666";
const OTHER_ORDER_ID = "ffffffff-0000-0000-0000-000000000000";

function callerWithCookie(cookieHeader?: string) {
  const headers = new Headers();
  if (cookieHeader !== undefined) {
    headers.set("cookie", cookieHeader);
  }
  return ordersRouter.createCaller({ headers });
}

async function expectUnauthorized(promise: Promise<unknown>) {
  await expect(promise).rejects.toSatisfy(
    (err: unknown) => err instanceof TRPCError && err.code === "UNAUTHORIZED"
  );
}

function expectNoDbCalls() {
  expect(mocks.getOrderById).not.toHaveBeenCalled();
  expect(mocks.confirmOrder).not.toHaveBeenCalled();
  expect(mocks.getMessagesForOrder).not.toHaveBeenCalled();
  expect(mocks.createMessage).not.toHaveBeenCalled();
}

beforeEach(() => {
  mocks.env.ORDER_ACCESS_SECRET = SECRET;
  mocks.env.DATABASE_URL = DB_URL;
  mocks.getOrderById.mockReset();
  mocks.confirmOrder.mockReset();
  mocks.getMessagesForOrder.mockReset();
  mocks.createMessage.mockReset();

  mocks.getOrderById.mockResolvedValue({
    id: ORDER_ID,
    status: "pending",
    designMode: "preview",
  });
  mocks.confirmOrder.mockResolvedValue({
    id: ORDER_ID,
    status: "confirmed",
  });
  mocks.getMessagesForOrder.mockResolvedValue([
    {
      id: "msg-1",
      orderId: ORDER_ID,
      sender: "studio",
      body: "Here is your preview.",
      photoUrl: null,
      photo: null,
      createdAt: new Date("2026-12-20T00:00:00Z"),
    },
  ]);
  mocks.createMessage.mockResolvedValue({
    id: "msg-2",
    orderId: ORDER_ID,
    sender: "customer",
    body: "Looks great!",
    photoUrl: null,
    photo: null,
    createdAt: new Date("2026-12-20T00:05:00Z"),
  });
});

const endpoints = [
  [
    "orders.messages",
    (caller: ReturnType<typeof ordersRouter.createCaller>) =>
      caller.messages({ id: ORDER_ID }),
  ],
  [
    "orders.sendMessage",
    (caller: ReturnType<typeof ordersRouter.createCaller>) =>
      caller.sendMessage({ id: ORDER_ID, body: "Looks great!" }),
  ],
  [
    "orders.confirm",
    (caller: ReturnType<typeof ordersRouter.createCaller>) =>
      caller.confirm({ id: ORDER_ID }),
  ],
] as const;

describe("orderProcedure — order_access cookie enforcement", () => {
  describe.each(endpoints)("%s", (_name, invoke) => {
    it("rejects with UNAUTHORIZED when no Cookie header is sent", async () => {
      await expectUnauthorized(invoke(callerWithCookie()));
      expectNoDbCalls();
    });

    it("rejects with UNAUTHORIZED when order_access cookie is missing", async () => {
      await expectUnauthorized(
        invoke(callerWithCookie("NEXT_LOCALE=en; other=value"))
      );
      expectNoDbCalls();
    });

    it("rejects with UNAUTHORIZED when order_access cookie is expired", async () => {
      const expiredToken = await createOrderAccess(
        ORDER_ID,
        SECRET,
        Date.now() - ORDER_ACCESS_TTL_MS - 1_000
      );
      await expectUnauthorized(
        invoke(callerWithCookie(`${ORDER_COOKIE}=${expiredToken}`))
      );
      expectNoDbCalls();
    });

    it("rejects with UNAUTHORIZED when order_access cookie belongs to a different order", async () => {
      const otherOrderToken = await createOrderAccess(
        OTHER_ORDER_ID,
        SECRET,
        Date.now()
      );
      await expectUnauthorized(
        invoke(callerWithCookie(`${ORDER_COOKIE}=${otherOrderToken}`))
      );
      expectNoDbCalls();
    });

    it("rejects with UNAUTHORIZED when order_access cookie signature is tampered", async () => {
      const token = await createOrderAccess(ORDER_ID, SECRET, Date.now());
      await expectUnauthorized(
        invoke(callerWithCookie(`${ORDER_COOKIE}=${token}x`))
      );
      expectNoDbCalls();
    });

    it("rejects with UNAUTHORIZED when order_access cookie is signed with a different secret", async () => {
      const token = await createOrderAccess(
        ORDER_ID,
        "another-secret-with-at-least-32-characters-long",
        Date.now()
      );
      await expectUnauthorized(
        invoke(callerWithCookie(`${ORDER_COOKIE}=${token}`))
      );
      expectNoDbCalls();
    });

    it("rejects with UNAUTHORIZED when order_access cookie was signed with DATABASE_URL", async () => {
      const dbSignedToken = await createOrderAccess(
        ORDER_ID,
        DB_URL,
        Date.now()
      );
      await expectUnauthorized(
        invoke(callerWithCookie(`${ORDER_COOKIE}=${dbSignedToken}`))
      );
      expectNoDbCalls();
    });

    it("rejects with UNAUTHORIZED when order_access cookie has malformed percent-encoding", async () => {
      await expectUnauthorized(
        invoke(callerWithCookie(`${ORDER_COOKIE}=%E0%A4%A`))
      );
      expectNoDbCalls();
    });

    it("rejects with UNAUTHORIZED when ORDER_ACCESS_SECRET is not configured even if DATABASE_URL is set", async () => {
      const token = await createOrderAccess(ORDER_ID, DB_URL, Date.now());
      mocks.env.ORDER_ACCESS_SECRET = undefined;
      mocks.env.DATABASE_URL = DB_URL;
      await expectUnauthorized(
        invoke(callerWithCookie(`${ORDER_COOKIE}=${token}`))
      );
      expectNoDbCalls();
    });
  });

  it("allows orders.messages when the signed cookie matches input.id", async () => {
    const token = await createOrderAccess(ORDER_ID, SECRET, Date.now());
    const caller = callerWithCookie(
      `NEXT_LOCALE=en; ${ORDER_COOKIE}=${token}; extra=1`
    );

    const result = await caller.messages({ id: ORDER_ID });

    expect(result).toEqual({
      status: "pending",
      messages: [
        {
          id: "msg-1",
          sender: "studio",
          body: "Here is your preview.",
          photoUrl: undefined,
          photo: undefined,
        },
      ],
    });
    expect(mocks.getOrderById).toHaveBeenCalledWith(ORDER_ID);
    expect(mocks.getMessagesForOrder).toHaveBeenCalledWith(ORDER_ID);
  });

  it("allows orders.sendMessage when the signed cookie matches input.id and validates message body", async () => {
    const token = await createOrderAccess(ORDER_ID, SECRET, Date.now());
    const caller = callerWithCookie(`${ORDER_COOKIE}=${token}`);

    const result = await caller.sendMessage({
      id: ORDER_ID,
      body: "  Looks great!  ",
      photoUrl: "https://store.public.blob.vercel-storage.com/pet.jpg",
      photo: "pet.jpg",
    });

    expect(mocks.createMessage).toHaveBeenCalledWith({
      orderId: ORDER_ID,
      sender: "customer",
      body: "Looks great!",
      photoUrl: "https://store.public.blob.vercel-storage.com/pet.jpg",
      photo: "pet.jpg",
    });
    expect(result.message.id).toBe("msg-2");

    // Downstream sendMessageInput validation still enforces non-empty messages
    // for authorized callers.
    await expect(
      caller.sendMessage({ id: ORDER_ID, body: "   " })
    ).rejects.toSatisfy(
      (err: unknown) => err instanceof TRPCError && err.code === "BAD_REQUEST"
    );
  });

  it("allows orders.confirm when the signed cookie matches input.id", async () => {
    const token = await createOrderAccess(ORDER_ID, SECRET, Date.now());
    const caller = callerWithCookie(`${ORDER_COOKIE}=${token}`);

    const result = await caller.confirm({ id: ORDER_ID });

    expect(result).toEqual({ status: "confirmed" });
    expect(mocks.confirmOrder).toHaveBeenCalledWith(ORDER_ID);
  });
});
