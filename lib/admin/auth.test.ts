import { describe, it, expect } from "vitest";
import {
  ADMIN_SESSION_TTL_MS,
  createAdminSession,
  verifyAdminSession,
} from "@/lib/admin/auth";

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
