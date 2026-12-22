import { beforeEach, describe, expect, it, vi } from "vitest";
import { DEFAULT_CHAT_GREETING } from "@/lib/orders/chat-greeting";

const db = vi.hoisted(() => ({ read: vi.fn(), save: vi.fn() }));
vi.mock("@/lib/env", () => ({ env: { ADMIN_PASSWORD: "pw" } }));
vi.mock("@/lib/db/chat-greeting", () => ({
  getChatGreetingOverrides: db.read,
  saveChatGreetingOverrides: db.save,
}));

import { ADMIN_COOKIE, createAdminSession } from "@/lib/admin/auth";
import { adminRouter } from "@/lib/trpc/routers/admin";

async function caller(signedIn: boolean) {
  const headers = new Headers();
  if (signedIn) {
    const session = await createAdminSession("pw", Date.now());
    headers.set("cookie", `${ADMIN_COOKIE}=${encodeURIComponent(session)}`);
  }
  return adminRouter.createCaller({ headers });
}

beforeEach(() => {
  db.read.mockReset().mockResolvedValue({});
  db.save.mockReset().mockResolvedValue(undefined);
});

describe("admin chat greeting", () => {
  it("requires an admin session to read or save", async () => {
    const anon = await caller(false);
    await expect(anon.chatGreeting()).rejects.toMatchObject({
      code: "UNAUTHORIZED",
    });
    await expect(
      anon.updateChatGreeting(DEFAULT_CHAT_GREETING)
    ).rejects.toMatchObject({ code: "UNAUTHORIZED" });
    expect(db.save).not.toHaveBeenCalled();
  });

  it("saves edits and returns the resulting text", async () => {
    const admin = await caller(true);
    const result = await admin.updateChatGreeting({
      ...DEFAULT_CHAT_GREETING,
      en: "Hello\nthere",
      es: "",
    });
    expect(db.save).toHaveBeenCalledWith({ en: "Hello\nthere" });
    expect(result).toEqual({ ...DEFAULT_CHAT_GREETING, en: "Hello\nthere" });
  });
});
