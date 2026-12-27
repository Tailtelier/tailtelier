import { beforeEach, describe, expect, it, vi } from "vitest";
import type { AdminAuditLog } from "./schema";

const mocks = vi.hoisted(() => ({
  insertedValues: [] as Array<Record<string, unknown>>,
  insertError: null as Error | null,
  returningResult: [] as AdminAuditLog[],
  selectResult: [] as AdminAuditLog[],
}));

vi.mock("./index", () => ({
  getDb: () => ({
    insert: () => ({
      values: (v: Record<string, unknown>) => {
        mocks.insertedValues.push(v);
        return {
          returning: async () => {
            if (mocks.insertError) throw mocks.insertError;
            return mocks.returningResult;
          },
        };
      },
    }),
    select: () => ({
      from: () => ({
        where: () => ({
          orderBy: async () => mocks.selectResult,
        }),
      }),
    }),
  }),
}));

import { listAuditLogsForOrder, recordAdminAuditLog } from "./audit-logs";

function makeAuditRow(overrides: Partial<AdminAuditLog> = {}): AdminAuditLog {
  return {
    id: "audit-1",
    actorEmail: "founder@tailtelier.com",
    action: "status_updated",
    orderId: "order-1",
    payload: {
      orderNumber: "TT-7K3P9QM",
      before: { status: "pending" },
      after: { status: "confirmed" },
    },
    ipAddress: "203.0.113.42",
    createdAt: new Date("2026-12-27T05:15:12.345Z"),
    ...overrides,
  };
}

beforeEach(() => {
  mocks.insertedValues.length = 0;
  mocks.insertError = null;
  mocks.returningResult = [makeAuditRow()];
  mocks.selectResult = [];
});

describe("recordAdminAuditLog", () => {
  it("normalizes actorEmail and persists all audit fields", async () => {
    const result = await recordAdminAuditLog({
      actorEmail: "  Founder@Tailtelier.com ",
      action: "status_updated",
      orderId: "order-1",
      payload: {
        orderNumber: "TT-7K3P9QM",
        before: { status: "pending" },
        after: { status: "confirmed" },
      },
      ipAddress: " 203.0.113.42 ",
    });

    expect(mocks.insertedValues).toEqual([
      {
        actorEmail: "founder@tailtelier.com",
        action: "status_updated",
        orderId: "order-1",
        payload: {
          orderNumber: "TT-7K3P9QM",
          before: { status: "pending" },
          after: { status: "confirmed" },
        },
        ipAddress: "203.0.113.42",
      },
    ]);
    expect(result?.id).toBe("audit-1");
  });

  it("defaults optional orderId, payload, and blank ipAddress", async () => {
    await recordAdminAuditLog({
      actorEmail: "founder@tailtelier.com",
      action: "confirmation_resent",
      ipAddress: "   ",
    });

    expect(mocks.insertedValues[0]).toEqual({
      actorEmail: "founder@tailtelier.com",
      action: "confirmation_resent",
      orderId: null,
      payload: {},
      ipAddress: null,
    });
  });

  it("logs and returns null instead of throwing when DB insert fails", async () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    mocks.insertError = new Error("connection reset");

    const result = await recordAdminAuditLog({
      actorEmail: "founder@tailtelier.com",
      action: "refund_issued",
      orderId: "order-1",
      payload: { orderNumber: "TT-7K3P9QM" },
    });

    expect(result).toBeNull();
    expect(errorSpy).toHaveBeenCalledWith(
      "[audit] Failed to record admin audit log",
      expect.objectContaining({
        actorEmail: "founder@tailtelier.com",
        action: "refund_issued",
        orderId: "order-1",
        error: "connection reset",
      })
    );
    errorSpy.mockRestore();
  });
});

describe("listAuditLogsForOrder", () => {
  it("returns audit rows for an order", async () => {
    const row = makeAuditRow();
    mocks.selectResult = [row];

    const rows = await listAuditLogsForOrder("order-1");
    expect(rows).toEqual([row]);
  });
});
