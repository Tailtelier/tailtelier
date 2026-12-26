import { describe, it, expect } from "vitest";
import {
  ADMIN_SESSION_TTL_MS,
  createAdminSession,
  readCookie,
  verifyAdminSession,
} from "@/lib/auth";

const PASSWORD = "super-secret-studio";
const NOW = 1_700_000_000_000;

describe("admin session", () => {
  it("verifies a freshly minted token", async () => {
    const token = await createAdminSession(PASSWORD, NOW);
    expect(await verifyAdminSession(token, PASSWORD, NOW)).toBe(true);
  });

  it("encodes the expiry as the first segment", async () => {
    const token = await createAdminSession(PASSWORD, NOW);
    const [exp] = token.split(".");
    expect(Number(exp)).toBe(NOW + ADMIN_SESSION_TTL_MS);
  });

  it("stays valid right up to (but not at) expiry", async () => {
    const token = await createAdminSession(PASSWORD, NOW);
    const expiry = NOW + ADMIN_SESSION_TTL_MS;
    expect(await verifyAdminSession(token, PASSWORD, expiry - 1)).toBe(true);
    expect(await verifyAdminSession(token, PASSWORD, expiry)).toBe(false);
    expect(await verifyAdminSession(token, PASSWORD, expiry + 1000)).toBe(false);
  });

  it("rejects a token signed with a different password", async () => {
    const token = await createAdminSession(PASSWORD, NOW);
    expect(await verifyAdminSession(token, "another-password", NOW)).toBe(false);
  });

  it("rejects a tampered expiry (signature no longer matches)", async () => {
    const token = await createAdminSession(PASSWORD, NOW);
    const [, sig] = token.split(".");
    const forged = `${NOW + ADMIN_SESSION_TTL_MS * 10}.${sig}`;
    expect(await verifyAdminSession(forged, PASSWORD, NOW)).toBe(false);
  });

  it("rejects a tampered signature", async () => {
    const token = await createAdminSession(PASSWORD, NOW);
    const [exp] = token.split(".");
    expect(await verifyAdminSession(`${exp}.deadbeef`, PASSWORD, NOW)).toBe(
      false
    );
  });

  it.each(["", undefined, "no-dot", ".onlysig", "123."])(
    "rejects a malformed token (%s)",
    async (token) => {
      expect(await verifyAdminSession(token, PASSWORD, NOW)).toBe(false);
    }
  );

  it("rejects a non-numeric expiry", async () => {
    const token = await createAdminSession(PASSWORD, NOW);
    const [, sig] = token.split(".");
    expect(await verifyAdminSession(`abc.${sig}`, PASSWORD, NOW)).toBe(false);
  });

  it("produces the same signature for the same inputs (deterministic)", async () => {
    const a = await createAdminSession(PASSWORD, NOW);
    const b = await createAdminSession(PASSWORD, NOW);
    expect(a).toBe(b);
  });
});

describe("readCookie", () => {
  it("returns undefined for null or empty header", () => {
    expect(readCookie(null, "admin_session")).toBeUndefined();
    expect(readCookie("", "admin_session")).toBeUndefined();
  });

  it("returns undefined when the target cookie is absent", () => {
    expect(readCookie("foo=bar; baz=qux", "admin_session")).toBeUndefined();
    expect(readCookie("my_admin_session=wrong", "admin_session")).toBeUndefined();
  });

  it("extracts a cookie among multiple cookies with surrounding whitespace", () => {
    expect(
      readCookie(
        "  foo = bar ;  admin_session = tok.sig ; baz = qux  ",
        "admin_session"
      )
    ).toBe("tok.sig");
  });

  it("ignores cookie segments without an '=' separator", () => {
    expect(readCookie("flagonly; admin_session=abc.123", "admin_session")).toBe(
      "abc.123"
    );
  });

  it("decodes URL-encoded cookie values", () => {
    expect(
      readCookie("admin_session=hello%20world%2Ftest%2B1", "admin_session")
    ).toBe("hello world/test+1");
  });

  it("preserves '=' characters inside the cookie value", () => {
    expect(readCookie("admin_session=abc=def==123", "admin_session")).toBe(
      "abc=def==123"
    );
  });

  it.each(["admin_session=%ZZ", "admin_session=abc%2", "admin_session=%E0%A4%A"])(
    "returns undefined for malformed percent-encoding (%s)",
    (header) => {
      expect(readCookie(header, "admin_session")).toBeUndefined();
    }
  );
});
