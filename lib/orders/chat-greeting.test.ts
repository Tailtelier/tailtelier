import { describe, expect, it } from "vitest";
import { routing } from "@/i18n/routing";
import {
  CHAT_GREETING_MAX_LENGTH,
  DEFAULT_CHAT_GREETING,
  chatGreetingInput,
  resolveChatGreeting,
  shouldGreet,
  toChatGreetingOverrides,
} from "@/lib/orders/chat-greeting";

describe("default greeting", () => {
  it.each(routing.locales)("fits the length limit (%s)", (locale) => {
    expect(DEFAULT_CHAT_GREETING[locale].length).toBeLessThanOrEqual(
      CHAT_GREETING_MAX_LENGTH
    );
  });

  it("lists every option and what we can't change", () => {
    const text = DEFAULT_CHAT_GREETING.en;
    expect(text).toMatch(/shape/i);
    expect(text).toMatch(/emojis \(front or back\)/i);
    expect(text).toMatch(/handwritten text/i);
    expect(text).toMatch(/can't change it.*fur, clothes or accessories/i);
  });
});

describe("overrides", () => {
  it("applies edits per locale over the defaults", () => {
    expect(resolveChatGreeting({ es: "Hola" })).toEqual({
      ...DEFAULT_CHAT_GREETING,
      es: "Hola",
    });
  });

  it("stores only real edits, so blank and default text use the default", () => {
    expect(
      toChatGreetingOverrides({
        en: DEFAULT_CHAT_GREETING.en,
        es: "  ",
        "zh-TW": " 嗨\n您好 ",
      })
    ).toEqual({ "zh-TW": "嗨\n您好" });
  });

  it("rejects text over the limit", () => {
    const input = {
      ...DEFAULT_CHAT_GREETING,
      en: "a".repeat(CHAT_GREETING_MAX_LENGTH + 1),
    };
    expect(chatGreetingInput.safeParse(input).success).toBe(false);
    expect(chatGreetingInput.safeParse(DEFAULT_CHAT_GREETING).success).toBe(true);
  });
});

describe("shouldGreet", () => {
  it.each([
    ["pending", "preview", true],
    ["pending", "skip", false],
    ["confirmed", "preview", false],
    ["confirmed", "skip", false],
    ["cancelled", "preview", false],
  ])("%s / %s → %s", (status, designMode, expected) => {
    expect(shouldGreet({ status, designMode })).toBe(expected);
  });
});
