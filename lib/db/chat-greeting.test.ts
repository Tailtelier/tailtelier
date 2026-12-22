import { beforeEach, describe, expect, it, vi } from "vitest";
import { DEFAULT_CHAT_GREETING } from "@/lib/orders/chat-greeting";

// An in-memory stand-in for the two tables involved. Inserting an existing id
// is a no-op, matching onConflictDoNothing on the primary key.
type Row = { id: string; body: string; sender: string; createdAt: Date };
const store = vi.hoisted(() => ({
  messages: [] as Row[],
  settings: async (): Promise<{ value: unknown }[]> => [],
  insertError: null as Error | null,
}));

vi.mock("@/lib/db/messages", () => ({
  getMessagesForOrder: async () =>
    [...store.messages].sort((a, b) => +a.createdAt - +b.createdAt),
}));
vi.mock("@/lib/db/index", () => ({
  getDb: () => ({
    select: () => ({ from: () => ({ where: () => store.settings() }) }),
    insert: () => ({
      values: (row: Row) => ({
        onConflictDoNothing: async () => {
          if (store.insertError) throw store.insertError;
          if (!store.messages.some((m) => m.id === row.id)) {
            store.messages.push(row);
          }
        },
      }),
    }),
  }),
}));

import { chatGreetingMessageId, openConversation } from "@/lib/db/chat-greeting";

const order = {
  id: "11111111-1111-4111-8111-111111111111",
  status: "pending",
  designMode: "preview" as const,
  createdAt: new Date("2026-01-01T00:00:00Z"),
};

beforeEach(() => {
  store.messages = [];
  store.settings = async () => [];
  store.insertError = null;
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("chatGreetingMessageId", () => {
  it("is a stable, well-formed UUID per order", () => {
    const id = chatGreetingMessageId(order.id);
    expect(id).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-8[0-9a-f]{3}-a[0-9a-f]{3}-[0-9a-f]{12}$/
    );
    expect(chatGreetingMessageId(order.id)).toBe(id);
    expect(chatGreetingMessageId("another-order")).not.toBe(id);
  });
});

describe("openConversation", () => {
  it("greets from the studio on the first visit", async () => {
    const messages = await openConversation(order, "zh-TW");
    expect(messages).toHaveLength(1);
    expect(messages[0]).toMatchObject({
      sender: "studio",
      body: DEFAULT_CHAT_GREETING["zh-TW"],
    });
  });

  it("doesn't repeat on a refresh, even in another language", async () => {
    await openConversation(order, "en");
    const messages = await openConversation(order, "es");
    expect(messages.map((m) => m.body)).toEqual([DEFAULT_CHAT_GREETING.en]);
  });

  it("sends once when two tabs open together", async () => {
    await Promise.all([
      openConversation(order, "en"),
      openConversation(order, "en"),
    ]);
    expect(store.messages).toHaveLength(1);
  });

  it("comes first even if the studio already wrote", async () => {
    store.messages.push({
      id: "studio-1",
      sender: "studio",
      body: "Your preview",
      createdAt: new Date("2026-01-02T00:00:00Z"),
    });
    const messages = await openConversation(order, "en");
    expect(messages.map((m) => m.body)).toEqual([
      DEFAULT_CHAT_GREETING.en,
      "Your preview",
    ]);
  });

  it("uses the team's edited text", async () => {
    store.settings = async () => [{ value: { en: "Edited" } }];
    expect((await openConversation(order, "en"))[0].body).toBe("Edited");
  });

  it("uses the default text when the setting can't be read", async () => {
    store.settings = async () => {
      throw new Error("relation does not exist");
    };
    expect((await openConversation(order, "en"))[0].body).toBe(
      DEFAULT_CHAT_GREETING.en
    );
  });

  it("still opens the conversation when the greeting can't be sent", async () => {
    store.insertError = new Error("db down");
    expect(await openConversation(order, "en")).toEqual([]);
  });

  it("doesn't greet orders that skipped design confirmation", async () => {
    expect(
      await openConversation(
        { ...order, status: "confirmed", designMode: "skip" },
        "en"
      )
    ).toEqual([]);
  });
});
