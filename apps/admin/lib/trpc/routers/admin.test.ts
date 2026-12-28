import { describe, it, expect, vi, beforeEach } from "vitest";
import { TRPCError } from "@trpc/server";
import type { Order, OrderMessage } from "@tailtelier/shared/db/schema";
import type { AdminSessionResult } from "@/lib/session";

const mocks = vi.hoisted(() => {
  class MockStripeError extends Error {}
  return {
    MockStripeError,
    env: {
      STRIPE_SECRET_KEY: "sk_test_123" as string | undefined,
      NEXT_PUBLIC_SITE_URL: "https://tailtelier.com" as string | undefined,
    },
    requireAdminSession: vi.fn<() => Promise<AdminSessionResult>>(),
    listOrders: vi.fn(),
    getOrderById: vi.fn(),
    updateOrderStatus: vi.fn(),
    setOrderTracking: vi.fn(),
    recordRefund: vi.fn(),
    createMessage: vi.fn(),
    getMessagesForOrder: vi.fn(),
    recordAdminAuditLog: vi.fn(),
    listAuditLogsForOrder: vi.fn(),
    listAdminAuditLogs: vi.fn(),
    sendEmail: vi.fn(),
    isEmailConfigured: vi.fn(),
    stripeRefundsCreate: vi.fn(),
  };
});

vi.mock("@/lib/env", () => ({
  env: mocks.env,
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
    getOrderById: mocks.getOrderById,
    updateOrderStatus: mocks.updateOrderStatus,
    setOrderTracking: mocks.setOrderTracking,
    recordRefund: mocks.recordRefund,
  };
});

vi.mock("@tailtelier/shared/db/messages", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("@tailtelier/shared/db/messages")>();
  return {
    ...actual,
    createMessage: mocks.createMessage,
    getMessagesForOrder: mocks.getMessagesForOrder,
  };
});

vi.mock("@tailtelier/shared/db/audit-logs", () => ({
  recordAdminAuditLog: mocks.recordAdminAuditLog,
  listAuditLogsForOrder: mocks.listAuditLogsForOrder,
  listAdminAuditLogs: mocks.listAdminAuditLogs,
}));

vi.mock("@tailtelier/shared/emails", () => ({
  sendEmail: mocks.sendEmail,
  isEmailConfigured: mocks.isEmailConfigured,
}));

vi.mock("@tailtelier/shared/emails/order-confirmation", () => ({
  OrderConfirmationEmail: (props: unknown) => ({ __email: "confirmation", props }),
}));

vi.mock("@tailtelier/shared/emails/order-shipped", () => ({
  OrderShippedEmail: (props: unknown) => ({ __email: "shipped", props }),
}));

vi.mock("@tailtelier/shared/emails/order-in-production", () => ({
  OrderInProductionEmail: (props: unknown) => ({ __email: "in_production", props }),
}));

vi.mock("@tailtelier/shared/emails/order-cancelled", () => ({
  OrderCancelledEmail: (props: unknown) => ({ __email: "cancelled", props }),
}));

vi.mock("stripe", () => {
  class MockStripe {
    static errors = {
      StripeError: mocks.MockStripeError,
    };
    refunds = {
      create: mocks.stripeRefundsCreate,
    };
  }
  return { default: MockStripe };
});

import { appRouter } from "@/lib/trpc/root";
import { trackingUrlSchema } from "@/lib/trpc/routers/admin";

function makeAuthenticatedSession(
  email = "founder@tailtelier.com"
): AdminSessionResult {
  return {
    status: "authenticated",
    user: {
      id: "u1",
      email,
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
  };
}

function makeOrder(overrides: Partial<Order> = {}): Order {
  return {
    id: "8f4e2c1a-9b7d-4e3f-a1c2-5d6e7f8a9b0c",
    orderNumber: "TT-7K3P9QM",
    stripeSessionId: "cs_test_123",
    stripePaymentIntentId: "pi_test_123",
    email: "customer@example.com",
    status: "confirmed",
    amountTotal: 6900,
    currency: "usd",
    items: [{ name: "Collar tag", quantity: 1, unitAmount: 6900 }],
    shipping: { name: "Ada Lovelace", address: null },
    designMode: "preview",
    trackingUrl: null,
    stripeRefundId: null,
    refundedAt: null,
    createdAt: new Date("2026-12-20T12:00:00.000Z"),
    ...overrides,
  };
}

beforeEach(() => {
  mocks.env.STRIPE_SECRET_KEY = "sk_test_123";
  mocks.env.NEXT_PUBLIC_SITE_URL = "https://tailtelier.com";
  mocks.requireAdminSession.mockReset();
  mocks.listOrders.mockReset();
  mocks.listOrders.mockResolvedValue({ orders: [], total: 0 });
  mocks.getOrderById.mockReset();
  mocks.updateOrderStatus.mockReset();
  mocks.setOrderTracking.mockReset();
  mocks.recordRefund.mockReset();
  mocks.createMessage.mockReset();
  mocks.getMessagesForOrder.mockReset();
  mocks.recordAdminAuditLog.mockReset();
  mocks.recordAdminAuditLog.mockResolvedValue(null);
  mocks.listAuditLogsForOrder.mockReset();
  mocks.listAuditLogsForOrder.mockResolvedValue([]);
  mocks.listAdminAuditLogs.mockReset();
  mocks.listAdminAuditLogs.mockResolvedValue({ logs: [], total: 0 });
  mocks.sendEmail.mockReset();
  mocks.sendEmail.mockResolvedValue(true);
  mocks.isEmailConfigured.mockReset();
  mocks.isEmailConfigured.mockReturnValue(true);
  mocks.stripeRefundsCreate.mockReset();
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
    mocks.requireAdminSession.mockResolvedValue(makeAuthenticatedSession());

    const result = await caller().admin.listOrders();
    expect(result).toMatchObject({ orders: [], total: 0 });
    expect(mocks.listOrders).toHaveBeenCalledTimes(1);
  });
});

describe("adminRouter audit logging", () => {
  const caller = (headersInit?: HeadersInit) =>
    appRouter.createCaller({
      headers: new Headers(
        headersInit ?? { "x-vercel-forwarded-for": "203.0.113.42" }
      ),
    });

  beforeEach(() => {
    mocks.requireAdminSession.mockResolvedValue(
      makeAuthenticatedSession("tony@tailtelier.com")
    );
  });

  describe("updateStatus -> status_updated", () => {
    it("records before/after status for non-shipping transitions", async () => {
      const existing = makeOrder({ status: "pending" });
      const updated = makeOrder({ status: "confirmed" });
      mocks.getOrderById.mockResolvedValue(existing);
      mocks.updateOrderStatus.mockResolvedValue(updated);

      const res = await caller().admin.updateStatus({
        id: existing.id,
        status: "confirmed",
      });

      expect(res).toEqual({ status: "confirmed", trackingUrl: null });
      expect(mocks.recordAdminAuditLog).toHaveBeenCalledTimes(1);
      expect(mocks.recordAdminAuditLog).toHaveBeenCalledWith({
        actorEmail: "tony@tailtelier.com",
        action: "status_updated",
        orderId: existing.id,
        ipAddress: "203.0.113.42",
        payload: {
          orderNumber: "TT-7K3P9QM",
          before: { status: "pending" },
          after: { status: "confirmed" },
        },
      });
    });

    it("records before/after status and trackingUrl when shipping", async () => {
      const existing = makeOrder({ status: "in_production", trackingUrl: null });
      const trackingUrl = "https://tools.usps.com/go/TrackConfirmAction?tLabels=123";
      const updated = makeOrder({ status: "shipped", trackingUrl });
      mocks.getOrderById.mockResolvedValue(existing);
      mocks.updateOrderStatus.mockResolvedValue(updated);

      await caller().admin.updateStatus({
        id: existing.id,
        status: "shipped",
        trackingUrl,
      });

      expect(mocks.recordAdminAuditLog).toHaveBeenCalledWith({
        actorEmail: "tony@tailtelier.com",
        action: "status_updated",
        orderId: existing.id,
        ipAddress: "203.0.113.42",
        payload: {
          orderNumber: "TT-7K3P9QM",
          before: { status: "in_production", trackingUrl: null },
          after: { status: "shipped", trackingUrl },
        },
      });
    });

    it("does not write an audit log when the transition is rejected", async () => {
      mocks.getOrderById.mockResolvedValue(makeOrder({ status: "delivered" }));

      await expect(
        caller().admin.updateStatus({
          id: makeOrder().id,
          status: "in_production",
        })
      ).rejects.toMatchObject({ code: "CONFLICT" });
      expect(mocks.recordAdminAuditLog).not.toHaveBeenCalled();
    });
  });

  describe("cancelOrder -> order_cancelled & refund_issued", () => {
    it("records only order_cancelled when refund is not requested", async () => {
      const existing = makeOrder({ status: "confirmed" });
      const cancelled = makeOrder({ status: "cancelled" });
      mocks.getOrderById.mockResolvedValue(existing);
      mocks.updateOrderStatus.mockResolvedValue(cancelled);

      const res = await caller().admin.cancelOrder({
        id: existing.id,
        refund: false,
      });

      expect(res).toEqual({
        status: "cancelled",
        refunded: false,
        refundError: undefined,
      });
      expect(mocks.recordAdminAuditLog).toHaveBeenCalledTimes(1);
      expect(mocks.recordAdminAuditLog).toHaveBeenCalledWith({
        actorEmail: "tony@tailtelier.com",
        action: "order_cancelled",
        orderId: existing.id,
        ipAddress: "203.0.113.42",
        payload: {
          orderNumber: "TT-7K3P9QM",
          before: { status: "confirmed" },
          after: { status: "cancelled" },
          refundRequested: false,
        },
      });
    });

    it("records both order_cancelled and refund_issued when Stripe refund succeeds", async () => {
      const existing = makeOrder({ status: "confirmed" });
      const cancelled = makeOrder({ status: "cancelled" });
      const refundedAt = new Date("2026-12-27T05:15:12.345Z");
      const refundedOrder = makeOrder({
        status: "cancelled",
        stripeRefundId: "re_test_999",
        refundedAt,
      });
      mocks.getOrderById.mockResolvedValue(existing);
      mocks.updateOrderStatus.mockResolvedValue(cancelled);
      mocks.stripeRefundsCreate.mockResolvedValue({ id: "re_test_999" });
      mocks.recordRefund.mockResolvedValue(refundedOrder);

      const res = await caller().admin.cancelOrder({
        id: existing.id,
        refund: true,
      });

      expect(res).toEqual({
        status: "cancelled",
        refunded: true,
        refundError: undefined,
      });
      expect(mocks.recordAdminAuditLog).toHaveBeenCalledTimes(2);
      expect(mocks.recordAdminAuditLog).toHaveBeenNthCalledWith(1, {
        actorEmail: "tony@tailtelier.com",
        action: "order_cancelled",
        orderId: existing.id,
        ipAddress: "203.0.113.42",
        payload: {
          orderNumber: "TT-7K3P9QM",
          before: { status: "confirmed" },
          after: { status: "cancelled" },
          refundRequested: true,
        },
      });
      expect(mocks.recordAdminAuditLog).toHaveBeenNthCalledWith(2, {
        actorEmail: "tony@tailtelier.com",
        action: "refund_issued",
        orderId: existing.id,
        ipAddress: "203.0.113.42",
        payload: {
          orderNumber: "TT-7K3P9QM",
          before: { stripeRefundId: null, refundedAt: null },
          after: {
            stripeRefundId: "re_test_999",
            refundedAt: refundedAt.toISOString(),
          },
          stripeRefundId: "re_test_999",
          recordedOnOrder: true,
          amountTotal: 6900,
          currency: "usd",
        },
      });
    });

    it("does not record refund_issued when Stripe refund fails", async () => {
      const existing = makeOrder({ status: "confirmed" });
      const cancelled = makeOrder({ status: "cancelled" });
      mocks.getOrderById.mockResolvedValue(existing);
      mocks.updateOrderStatus.mockResolvedValue(cancelled);
      mocks.stripeRefundsCreate.mockRejectedValue(
        new mocks.MockStripeError("card expired")
      );

      const res = await caller().admin.cancelOrder({
        id: existing.id,
        refund: true,
      });

      expect(res.refunded).toBe(false);
      expect(res.refundError).toContain("card expired");
      expect(mocks.recordAdminAuditLog).toHaveBeenCalledTimes(1);
      expect(mocks.recordAdminAuditLog.mock.calls[0]?.[0]?.action).toBe(
        "order_cancelled"
      );
    });

    it("still records refund_issued with recordedOnOrder: false if Stripe succeeds but recordRefund fails", async () => {
      const existing = makeOrder({ status: "confirmed" });
      const cancelled = makeOrder({ status: "cancelled" });
      mocks.getOrderById.mockResolvedValue(existing);
      mocks.updateOrderStatus.mockResolvedValue(cancelled);
      mocks.stripeRefundsCreate.mockResolvedValue({ id: "re_partial_1" });
      mocks.recordRefund.mockRejectedValue(new Error("db timeout"));

      const res = await caller().admin.cancelOrder({
        id: existing.id,
        refund: true,
      });

      expect(res.refunded).toBe(false);
      expect(mocks.recordAdminAuditLog).toHaveBeenCalledTimes(2);
      expect(mocks.recordAdminAuditLog).toHaveBeenNthCalledWith(2, {
        actorEmail: "tony@tailtelier.com",
        action: "refund_issued",
        orderId: existing.id,
        ipAddress: "203.0.113.42",
        payload: {
          orderNumber: "TT-7K3P9QM",
          before: { stripeRefundId: null, refundedAt: null },
          after: { stripeRefundId: null, refundedAt: null },
          stripeRefundId: "re_partial_1",
          recordedOnOrder: false,
          amountTotal: 6900,
          currency: "usd",
        },
      });
    });

    it("does not emit a duplicate refund_issued when order was already refunded", async () => {
      const existing = makeOrder({
        status: "confirmed",
        stripeRefundId: "re_existing",
        refundedAt: new Date("2026-12-21T00:00:00.000Z"),
      });
      const cancelled = makeOrder({ ...existing, status: "cancelled" });
      mocks.getOrderById.mockResolvedValue(existing);
      mocks.updateOrderStatus.mockResolvedValue(cancelled);

      const res = await caller().admin.cancelOrder({
        id: existing.id,
        refund: true,
      });

      expect(res.refunded).toBe(true);
      expect(mocks.stripeRefundsCreate).not.toHaveBeenCalled();
      expect(mocks.recordAdminAuditLog).toHaveBeenCalledTimes(1);
      expect(mocks.recordAdminAuditLog.mock.calls[0]?.[0]?.action).toBe(
        "order_cancelled"
      );
    });
  });

  describe("setTracking -> tracking_updated", () => {
    it("records before/after trackingUrl on update and clear", async () => {
      const oldUrl = "https://tools.usps.com/go/TrackConfirmAction?tLabels=111";
      const newUrl = "https://www.ups.com/track?tracknum=1Z999";
      const existing = makeOrder({ status: "shipped", trackingUrl: oldUrl });
      const updated = makeOrder({ status: "shipped", trackingUrl: newUrl });
      mocks.getOrderById.mockResolvedValue(existing);
      mocks.setOrderTracking.mockResolvedValue(updated);

      const res = await caller({ "x-forwarded-for": "198.51.100.7, 10.0.0.1" })
        .admin.setTracking({
          id: existing.id,
          trackingUrl: newUrl,
        });

      expect(res).toEqual({ trackingUrl: newUrl });
      expect(mocks.recordAdminAuditLog).toHaveBeenCalledWith({
        actorEmail: "tony@tailtelier.com",
        action: "tracking_updated",
        orderId: existing.id,
        ipAddress: "198.51.100.7",
        payload: {
          orderNumber: "TT-7K3P9QM",
          before: { trackingUrl: oldUrl },
          after: { trackingUrl: newUrl },
        },
      });
    });

    it("does not write an audit log when order is missing or not shipped", async () => {
      mocks.getOrderById.mockResolvedValue(null);
      await expect(
        caller().admin.setTracking({
          id: makeOrder().id,
          trackingUrl: null,
        })
      ).rejects.toMatchObject({ code: "NOT_FOUND" });

      mocks.getOrderById.mockResolvedValue(makeOrder({ status: "confirmed" }));
      mocks.setOrderTracking.mockResolvedValue(null);
      await expect(
        caller().admin.setTracking({
          id: makeOrder().id,
          trackingUrl: null,
        })
      ).rejects.toMatchObject({ code: "CONFLICT" });

      expect(mocks.recordAdminAuditLog).not.toHaveBeenCalled();
    });
  });

  describe("resendConfirmation -> confirmation_resent", () => {
    it("records confirmation_resent after email send succeeds", async () => {
      const order = makeOrder();
      mocks.getOrderById.mockResolvedValue(order);
      mocks.isEmailConfigured.mockReturnValue(true);
      mocks.sendEmail.mockResolvedValue(true);

      const res = await caller({}).admin.resendConfirmation({ id: order.id });

      expect(res).toEqual({ sent: true, to: "customer@example.com" });
      expect(mocks.recordAdminAuditLog).toHaveBeenCalledWith({
        actorEmail: "tony@tailtelier.com",
        action: "confirmation_resent",
        orderId: order.id,
        ipAddress: null,
        payload: {
          orderNumber: "TT-7K3P9QM",
          to: "customer@example.com",
        },
      });
    });

    it("does not write an audit log when email delivery fails", async () => {
      mocks.getOrderById.mockResolvedValue(makeOrder());
      mocks.isEmailConfigured.mockReturnValue(true);
      mocks.sendEmail.mockResolvedValue(false);

      await expect(
        caller().admin.resendConfirmation({ id: makeOrder().id })
      ).rejects.toMatchObject({ code: "INTERNAL_SERVER_ERROR" });
      expect(mocks.recordAdminAuditLog).not.toHaveBeenCalled();
    });
  });

  describe("sendMessage -> message_sent", () => {
    it("records message_sent metadata after inserting the message", async () => {
      const order = makeOrder({ status: "pending" });
      const blobUrl =
        "https://store.public.blob.vercel-storage.com/conversation-photos/proof.png";
      const createdMessage: OrderMessage = {
        id: "msg-uuid-1",
        orderId: order.id,
        sender: "studio",
        body: "Here is your engraving preview!",
        photoUrl: blobUrl,
        photo: "proof.png",
        createdAt: new Date("2026-12-27T05:20:00.000Z"),
      };
      mocks.getOrderById.mockResolvedValue(order);
      mocks.createMessage.mockResolvedValue(createdMessage);

      const res = await caller().admin.sendMessage({
        id: order.id,
        body: "Here is your engraving preview!",
        photoUrl: blobUrl,
        photo: "proof.png",
      });

      expect(res.message.id).toBe("msg-uuid-1");
      expect(mocks.recordAdminAuditLog).toHaveBeenCalledWith({
        actorEmail: "tony@tailtelier.com",
        action: "message_sent",
        orderId: order.id,
        ipAddress: "203.0.113.42",
        payload: {
          orderNumber: "TT-7K3P9QM",
          messageId: "msg-uuid-1",
          bodyLength: 31,
          hasPhoto: true,
          photo: "proof.png",
        },
      });
    });

    it("does not write an audit log when the conversation is closed", async () => {
      mocks.getOrderById.mockResolvedValue(makeOrder({ status: "cancelled" }));

      await expect(
        caller().admin.sendMessage({
          id: makeOrder().id,
          body: "Too late",
        })
      ).rejects.toMatchObject({ code: "CONFLICT" });
      expect(mocks.recordAdminAuditLog).not.toHaveBeenCalled();
    });
  });

  describe("getOrder & listAuditLogs read queries", () => {
    it("returns serialized auditLogs alongside order and messages in getOrder", async () => {
      const order = makeOrder();
      const createdAt = new Date("2026-12-27T05:15:12.345Z");
      mocks.getOrderById.mockResolvedValue(order);
      mocks.getMessagesForOrder.mockResolvedValue([]);
      mocks.listAuditLogsForOrder.mockResolvedValue([
        {
          id: "audit-1",
          actorEmail: "tony@tailtelier.com",
          action: "status_updated",
          orderId: order.id,
          payload: {
            orderNumber: "TT-7K3P9QM",
            before: { status: "pending" },
            after: { status: "confirmed" },
          },
          ipAddress: "203.0.113.42",
          createdAt,
        },
      ]);

      const res = await caller().admin.getOrder({ id: order.id });

      expect(mocks.listAuditLogsForOrder).toHaveBeenCalledWith(order.id);
      expect(res.auditLogs).toEqual([
        {
          id: "audit-1",
          actorEmail: "tony@tailtelier.com",
          action: "status_updated",
          orderId: order.id,
          payload: {
            orderNumber: "TT-7K3P9QM",
            before: { status: "pending" },
            after: { status: "confirmed" },
          },
          ipAddress: "203.0.113.42",
          createdAt: createdAt.toISOString(),
        },
      ]);
    });

    it("forwards filters and pagination to listAdminAuditLogs and computes pageCount", async () => {
      const createdAt = new Date("2026-12-27T05:15:12.345Z");
      mocks.listAdminAuditLogs.mockResolvedValue({
        logs: [
          {
            id: "audit-2",
            actorEmail: "aurora@tailtelier.com",
            action: "refund_issued",
            orderId: makeOrder().id,
            payload: { orderNumber: "TT-7K3P9QM", stripeRefundId: "re_1" },
            ipAddress: "198.51.100.14",
            createdAt,
          },
        ],
        total: 25,
      });

      const res = await caller().admin.listAuditLogs({
        action: "refund_issued",
        search: "  TT-7K3P9QM  ",
        page: 1,
        pageSize: 10,
      });

      expect(mocks.listAdminAuditLogs).toHaveBeenCalledWith({
        action: "refund_issued",
        orderId: undefined,
        search: "TT-7K3P9QM",
        limit: 10,
        offset: 10,
      });
      expect(res).toEqual({
        logs: [
          {
            id: "audit-2",
            actorEmail: "aurora@tailtelier.com",
            action: "refund_issued",
            orderId: makeOrder().id,
            payload: { orderNumber: "TT-7K3P9QM", stripeRefundId: "re_1" },
            ipAddress: "198.51.100.14",
            createdAt: createdAt.toISOString(),
          },
        ],
        total: 25,
        page: 1,
        pageSize: 10,
        pageCount: 3,
      });
    });

    it("rejects unauthenticated calls to listAuditLogs", async () => {
      mocks.requireAdminSession.mockResolvedValue({
        status: "unauthenticated",
      });
      await expect(caller().admin.listAuditLogs()).rejects.toMatchObject({
        code: "UNAUTHORIZED",
      });
      expect(mocks.listAdminAuditLogs).not.toHaveBeenCalled();
    });
  });
});
