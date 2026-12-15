import { describe, it, expect, vi, beforeEach } from "vitest";

// postGreetingOnce talks to the (lazy) database and the settings store. A tiny
// fake records the claim UPDATEs and message INSERTs so the tests can assert
// the exactly-once behavior without a real Postgres.
const mocks = vi.hoisted(() => ({
  claimResult: [{ id: "order-1" }] as Array<{ id: string }>,
  updates: [] as Array<Record<string, unknown>>,
  inserted: [] as Array<Record<string, unknown>>,
  insertError: null as Error | null,
  setting: null as string | null,
}));

vi.mock("@/lib/db/index", () => ({
  getDb: () => ({
    update: () => ({
      set: (v: Record<string, unknown>) => {
        mocks.updates.push(v);
        return {
          where: () => {
            const result = Promise.resolve([]);
            return Object.assign(result, {
              returning: async () => mocks.claimResult,
            });
          },
        };
      },
    }),
    insert: () => ({
      values: (v: Record<string, unknown>) => ({
        returning: async () => {
          if (mocks.insertError) throw mocks.insertError;
          mocks.inserted.push(v);
          return [{ id: "msg-1", ...v }];
        },
      }),
    }),
  }),
}));
vi.mock("@/lib/db/settings", () => ({
  getSetting: async () => mocks.setting,
}));

import { postGreetingOnce } from "@/lib/db/greeting";
import { defaultGreeting } from "@/lib/orders/greeting";

const createdAt = new Date("2026-12-01T10:00:00Z");
const order = { id: "order-1", status: "pending", greetingSentAt: null, createdAt };

beforeEach(() => {
  mocks.claimResult = [{ id: "order-1" }];
  mocks.updates = [];
  mocks.inserted = [];
  mocks.insertError = null;
  mocks.setting = null;
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("postGreetingOnce", () => {
  it("claims the order and posts the default greeting as the first studio message", async () => {
    const msg = await postGreetingOnce(order, [], "en");
    expect(msg).not.toBeNull();
    expect(mocks.updates[0]).toHaveProperty("greetingSentAt");
    expect(mocks.inserted).toEqual([
      {
        orderId: "order-1",
        sender: "studio",
        body: defaultGreeting("en"),
        createdAt,
      },
    ]);
  });

  it("uses the studio's saved text for the locale", async () => {
    mocks.setting = "¡Hola! Personalizado 🐾";
    await postGreetingOnce(order, [], "es");
    expect(mocks.inserted[0].body).toBe("¡Hola! Personalizado 🐾");
  });

  it("does nothing when the order was already greeted (refresh / revisit)", async () => {
    const msg = await postGreetingOnce(
      { ...order, greetingSentAt: new Date() },
      [{ sender: "studio" }],
      "en"
    );
    expect(msg).toBeNull();
    expect(mocks.updates).toHaveLength(0);
    expect(mocks.inserted).toHaveLength(0);
  });

  it("does nothing when a concurrent request already claimed it", async () => {
    mocks.claimResult = [];
    expect(await postGreetingOnce(order, [], "en")).toBeNull();
    expect(mocks.inserted).toHaveLength(0);
  });

  it("skips closed conversations and threads the customer already started", async () => {
    expect(await postGreetingOnce({ ...order, status: "delivered" }, [], "en")).toBeNull();
    expect(await postGreetingOnce(order, [{ sender: "customer" }], "en")).toBeNull();
    expect(mocks.updates).toHaveLength(0);
  });

  it("never throws, and releases the claim when the insert fails", async () => {
    mocks.insertError = new Error("db down");
    await expect(postGreetingOnce(order, [], "en")).resolves.toBeNull();
    expect(mocks.updates.at(-1)).toEqual({ greetingSentAt: null });
  });
});
