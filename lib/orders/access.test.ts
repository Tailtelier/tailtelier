import { describe, it, expect } from "vitest";
import { createOrderAccess, verifyOrderAccess } from "@/lib/orders/access";

const ORDER = "a1b2c3d4-1111-2222-3333-444455556666";
const OTHER = "ffffffff-0000-0000-0000-000000000000";
const SECRET = "postgres://user:pass@host/db";
const NOW = 1_700_000_000_000;

describe("order access cookie", () => {
  it("verifies a freshly minted token for the same order", async () => {
    const token = await createOrderAccess(ORDER, SECRET, NOW);
    expect(await verifyOrderAccess(token, ORDER, SECRET, NOW + 1000)).toBe(true);
  });

  it("rejects a token for a different order (scoped to one order)", async () => {
    const token = await createOrderAccess(ORDER, SECRET, NOW);
    expect(await verifyOrderAccess(token, OTHER, SECRET, NOW + 1000)).toBe(false);
  });

  it("rejects an expired token", async () => {
    const token = await createOrderAccess(ORDER, SECRET, NOW);
    const wayLater = NOW + 31 * 24 * 60 * 60 * 1000;
    expect(await verifyOrderAccess(token, ORDER, SECRET, wayLater)).toBe(false);
  });

  it("rejects a token signed with a different secret", async () => {
    const token = await createOrderAccess(ORDER, SECRET, NOW);
    expect(
      await verifyOrderAccess(token, ORDER, "another-secret", NOW + 1000)
    ).toBe(false);
  });

  it("rejects a tampered signature and malformed input", async () => {
    const token = await createOrderAccess(ORDER, SECRET, NOW);
    expect(
      await verifyOrderAccess(token + "x", ORDER, SECRET, NOW + 1000)
    ).toBe(false);
    expect(await verifyOrderAccess(undefined, ORDER, SECRET, NOW)).toBe(false);
    expect(await verifyOrderAccess("not.a.validtoken", ORDER, SECRET, NOW)).toBe(
      false
    );
    expect(await verifyOrderAccess("only-one-part", ORDER, SECRET, NOW)).toBe(
      false
    );
  });
});
