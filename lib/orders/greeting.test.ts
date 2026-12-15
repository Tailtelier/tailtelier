import { describe, it, expect } from "vitest";
import {
  GREETING_MAX_LENGTH,
  GREETING_MAX_LINES,
  defaultGreeting,
  greetingInput,
  greetingSettingKey,
  resolveGreeting,
  shouldGreet,
} from "@/lib/orders/greeting";
import { routing } from "@/i18n/routing";

describe("defaultGreeting", () => {
  it.each(routing.locales)(
    "%s lists all three options and the portrait limit, within the size budget",
    (locale) => {
      const text = defaultGreeting(locale);
      // Three bulleted options: shape, small emojis (front/back), handwriting.
      expect(text.match(/^• /gm)).toHaveLength(3);
      expect(text.length).toBeLessThanOrEqual(GREETING_MAX_LENGTH);
      expect(text.split("\n").length).toBeLessThanOrEqual(GREETING_MAX_LINES);
      expect(greetingInput.safeParse({ locale, text }).success).toBe(true);
    }
  );

  it("mentions every option and the portrait limit in English", () => {
    const text = defaultGreeting("en");
    expect(text).toMatch(/shape/i);
    expect(text).toMatch(/emojis on the front or back/i);
    expect(text).toMatch(/handwritten text/i);
    expect(text).toMatch(/fur, clothes or accessories/i);
  });

  it("falls back to English for an unknown locale", () => {
    expect(defaultGreeting("fr")).toBe(defaultGreeting("en"));
  });
});

describe("resolveGreeting", () => {
  it("uses the studio's custom text when set", () => {
    expect(resolveGreeting("es", "  ¡Hola! 🐶  ")).toBe("¡Hola! 🐶");
  });

  it.each([null, undefined, "", "   "])(
    "falls back to the default for %j",
    (custom) => {
      expect(resolveGreeting("zh-TW", custom)).toBe(defaultGreeting("zh-TW"));
    }
  );
});

describe("greetingSettingKey", () => {
  it("is distinct per locale", () => {
    const keys = routing.locales.map(greetingSettingKey);
    expect(new Set(keys).size).toBe(keys.length);
  });
});

describe("greetingInput", () => {
  it("normalizes CRLF and trims", () => {
    const parsed = greetingInput.parse({ locale: "en", text: " a\r\nb \r\n" });
    expect(parsed.text).toBe("a\nb");
  });

  it("allows an empty text (reset to default)", () => {
    expect(greetingInput.parse({ locale: "en", text: "  " }).text).toBe("");
  });

  it("rejects text that wouldn't fit on one phone screen", () => {
    const long = "x".repeat(GREETING_MAX_LENGTH + 1);
    const tall = Array(GREETING_MAX_LINES + 1).fill("line").join("\n");
    expect(greetingInput.safeParse({ locale: "en", text: long }).success).toBe(false);
    expect(greetingInput.safeParse({ locale: "en", text: tall }).success).toBe(false);
  });

  it("rejects unknown locales", () => {
    expect(greetingInput.safeParse({ locale: "fr", text: "hi" }).success).toBe(false);
  });
});

describe("shouldGreet", () => {
  const base = { canMessage: true, greetingSentAt: null, hasCustomerMessage: false };

  it("greets an open, never-greeted conversation the customer hasn't written in", () => {
    expect(shouldGreet(base)).toBe(true);
  });

  it("never greets twice", () => {
    expect(shouldGreet({ ...base, greetingSentAt: new Date() })).toBe(false);
  });

  it("skips closed conversations", () => {
    expect(shouldGreet({ ...base, canMessage: false })).toBe(false);
  });

  it("skips threads the customer already started", () => {
    expect(shouldGreet({ ...base, hasCustomerMessage: true })).toBe(false);
  });
});
