import { describe, expect, it } from "vitest";
import { safeReturnTo } from "./return-to";

describe("safeReturnTo", () => {
  it("allows internal admin paths, query strings, and hashes", () => {
    expect(safeReturnTo("/orders")).toBe("/orders");
    expect(safeReturnTo("/orders/ord_123")).toBe("/orders/ord_123");
    expect(safeReturnTo("/orders/ord_123?tab=messages#latest")).toBe(
      "/orders/ord_123?tab=messages#latest"
    );
  });

  it("falls back to /orders for null or empty values", () => {
    expect(safeReturnTo(null)).toBe("/orders");
    expect(safeReturnTo("")).toBe("/orders");
  });

  it.each([
    "//evil.com",
    "//evil.com/orders",
    "/\\evil.com",
    "/\\evil.com/orders",
    "/orders\\..\\evil.com",
    "/\t/evil.com",
    "/\r\n/evil.com",
    "https://evil.com/orders",
    "http://evil.com",
    "javascript:alert(1)",
    "evil.com/orders",
  ])("rejects open-redirect payload %s", (payload) => {
    expect(safeReturnTo(payload)).toBe("/orders");
  });

  it.each([
    "/login",
    "/login?error=1",
    "/login/callback",
    "/orders/../login",
  ])("rejects login-loop path %s", (payload) => {
    expect(safeReturnTo(payload)).toBe("/orders");
  });
});
