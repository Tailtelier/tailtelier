import { describe, it, expect } from "vitest";
import {
  formatMoney,
  formatDate,
  firstName,
} from "@/lib/emails/order-confirmation";

describe("formatMoney", () => {
  it("formats minor units as USD", () => {
    expect(formatMoney(5000, "usd")).toBe("$50.00");
  });

  it("formats minor units in another currency", () => {
    expect(formatMoney(100, "gbp")).toBe("£1.00");
  });

  it("falls back to plain dollar formatting when currency is null", () => {
    expect(formatMoney(2599, null)).toBe("$25.99");
  });

  it("falls back to plain dollar formatting for an unknown currency code", () => {
    expect(formatMoney(1000, "notacurrency")).toBe("$10.00");
  });
});

describe("formatDate", () => {
  it("formats a Unix-seconds timestamp (Stripe's format)", () => {
    // 2024-06-24T12:00:00Z
    expect(formatDate(1719230400)).toBe("Jun 24, 2024");
  });

  it("formats a Date instance", () => {
    expect(formatDate(new Date("2024-06-24T12:00:00Z"))).toBe("Jun 24, 2024");
  });

  it("returns null for null/undefined", () => {
    expect(formatDate(null)).toBeNull();
    expect(formatDate(undefined)).toBeNull();
  });

  it("returns null for an invalid date", () => {
    expect(formatDate(new Date("not a date"))).toBeNull();
  });
});

describe("firstName", () => {
  it("extracts the first token of a full name", () => {
    expect(firstName("John Doe")).toBe("John");
  });

  it("trims surrounding whitespace", () => {
    expect(firstName("  Ada  Lovelace ")).toBe("Ada");
  });

  it("returns null for empty or nullish input", () => {
    expect(firstName("")).toBeNull();
    expect(firstName(null)).toBeNull();
    expect(firstName(undefined)).toBeNull();
    expect(firstName("   ")).toBeNull();
  });
});
