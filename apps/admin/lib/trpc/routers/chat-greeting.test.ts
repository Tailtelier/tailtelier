import { beforeEach, describe, expect, it, vi } from "vitest";
import { DEFAULT_CHAT_GREETING } from "@tailtelier/shared/orders/chat-greeting";
import type { AdminSessionResult } from "@/lib/session";

const mocks = vi.hoisted(() => ({
  read: vi.fn(),
  save: vi.fn(),
  requireAdminSession: vi.fn<() => Promise<AdminSessionResult>>(),
}));
vi.mock("@/lib/env", () => ({ env: {} }));
vi.mock("@/lib/session", () => ({
  requireAdminSession: mocks.requireAdminSession,
}));
vi.mock("@tailtelier/shared/db/chat-greeting", () => ({
  getChatGreetingOverrides: mocks.read,
  saveChatGreetingOverrides: mocks.save,
}));

import { adminRouter } from "@/lib/trpc/routers/admin";

function caller(signedIn: boolean) {
  mocks.requireAdminSession.mockResolvedValue(
    signedIn
      ? {
          status: "authenticated",
          user: {
            id: "u1",
            email: "studio@example.com",
            name: "Studio",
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
        }
      : { status: "unauthenticated" }
  );
  return adminRouter.createCaller({ headers: new Headers() });
}

beforeEach(() => {
  mocks.read.mockReset().mockResolvedValue({});
  mocks.save.mockReset().mockResolvedValue(undefined);
});

describe("admin chat greeting", () => {
  it("requires an admin session to read or save", async () => {
    const anon = caller(false);
    await expect(anon.chatGreeting()).rejects.toMatchObject({
      code: "UNAUTHORIZED",
    });
    await expect(
      anon.updateChatGreeting(DEFAULT_CHAT_GREETING)
    ).rejects.toMatchObject({ code: "UNAUTHORIZED" });
    expect(mocks.save).not.toHaveBeenCalled();
  });

  it("saves edits and returns the resulting text", async () => {
    const admin = caller(true);
    const result = await admin.updateChatGreeting({
      ...DEFAULT_CHAT_GREETING,
      en: "Hello\nthere",
      es: "",
    });
    expect(mocks.save).toHaveBeenCalledWith({ en: "Hello\nthere" });
    expect(result).toEqual({ ...DEFAULT_CHAT_GREETING, en: "Hello\nthere" });
  });
});
