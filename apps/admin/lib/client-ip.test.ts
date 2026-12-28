import { describe, expect, it } from "vitest";
import { ADMIN_IP_ADDRESS_HEADERS, extractClientIp } from "./client-ip";

describe("extractClientIp", () => {
  it("returns null when no IP headers are present", () => {
    expect(extractClientIp(new Headers())).toBeNull();
  });

  it("prefers x-vercel-forwarded-for over x-real-ip and x-forwarded-for", () => {
    const headers = new Headers({
      "x-vercel-forwarded-for": "198.51.100.10",
      "x-real-ip": "203.0.113.20",
      "x-forwarded-for": "192.0.2.30",
    });
    expect(extractClientIp(headers)).toBe("198.51.100.10");
  });

  it("falls back to x-real-ip, then x-forwarded-for", () => {
    expect(
      extractClientIp(
        new Headers({
          "x-real-ip": "203.0.113.20",
          "x-forwarded-for": "192.0.2.30",
        })
      )
    ).toBe("203.0.113.20");

    expect(
      extractClientIp(new Headers({ "x-forwarded-for": "192.0.2.30" }))
    ).toBe("192.0.2.30");
  });

  it("takes the left-most entry from a comma-separated list", () => {
    const headers = new Headers({
      "x-forwarded-for": "  203.0.113.42 , 10.0.0.1, 10.0.0.2 ",
    });
    expect(extractClientIp(headers)).toBe("203.0.113.42");
  });

  it("accepts IPv6 addresses", () => {
    const headers = new Headers({
      "x-vercel-forwarded-for": "2001:db8:85a3::8a2e:370:7334",
    });
    expect(extractClientIp(headers)).toBe("2001:db8:85a3::8a2e:370:7334");
  });

  it("ignores blank or whitespace-containing malformed tokens and falls back", () => {
    const headers = new Headers({
      "x-vercel-forwarded-for": "   , bad token",
      "x-real-ip": "203.0.113.99",
    });
    expect(extractClientIp(headers)).toBe("203.0.113.99");
  });

  it("caps overly long values at 64 characters", () => {
    const longValue = "a".repeat(120);
    const headers = new Headers({ "x-real-ip": longValue });
    expect(extractClientIp(headers)).toHaveLength(64);
  });

  it("keeps the expected Vercel-first header order", () => {
    expect(ADMIN_IP_ADDRESS_HEADERS).toEqual([
      "x-vercel-forwarded-for",
      "x-real-ip",
      "x-forwarded-for",
    ]);
  });
});
