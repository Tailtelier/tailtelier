import { describe, it, expect } from "vitest";
import {
  generateOrderNumber,
  normalizeOrderNumber,
  isOrderNumber,
} from "@/lib/orders/order-number";

describe("generateOrderNumber", () => {
  it("produces the canonical TT-XXXXXXX shape", () => {
    expect(generateOrderNumber()).toMatch(/^TT-[0-9A-HJKMNP-TV-Z]{7}$/);
  });

  it("never includes the ambiguous characters I, L, O, U", () => {
    for (let i = 0; i < 200; i++) {
      const body = generateOrderNumber().replace(/^TT-/, "");
      expect(body).not.toMatch(/[ILOU]/);
    }
  });

  it("round-trips through normalizeOrderNumber unchanged", () => {
    for (let i = 0; i < 50; i++) {
      const ref = generateOrderNumber();
      expect(normalizeOrderNumber(ref)).toBe(ref);
    }
  });

  it("is overwhelmingly likely to be unique across a batch", () => {
    const seen = new Set<string>();
    for (let i = 0; i < 1000; i++) seen.add(generateOrderNumber());
    // 32-bit space; a 1000-draw collision is astronomically unlikely.
    expect(seen.size).toBe(1000);
  });
});

describe("normalizeOrderNumber", () => {
  it("accepts the canonical form", () => {
    expect(normalizeOrderNumber("TT-7K3P9QM")).toBe("TT-7K3P9QM");
  });

  it("is case-insensitive", () => {
    expect(normalizeOrderNumber("tt-7k3p9qm")).toBe("TT-7K3P9QM");
  });

  it("tolerates missing or extra hyphens and spaces", () => {
    expect(normalizeOrderNumber("TT7K3P9QM")).toBe("TT-7K3P9QM");
    expect(normalizeOrderNumber(" TT 7K3 P9QM ")).toBe("TT-7K3P9QM");
    expect(normalizeOrderNumber("TT-7K3-P9QM")).toBe("TT-7K3P9QM");
  });

  it("maps look-alike characters (O→0, I/L→1)", () => {
    // O, I and L aren't in the alphabet; they collapse onto 0 and 1.
    expect(normalizeOrderNumber("TT-OIL0000")).toBe("TT-0110000");
  });

  it("extracts the reference from a pasted order URL", () => {
    expect(
      normalizeOrderNumber("https://tailtelier.com/orders/TT-7K3P9QM")
    ).toBe("TT-7K3P9QM");
  });

  it("rejects input of the wrong length", () => {
    expect(normalizeOrderNumber("TT-7K3P9")).toBeNull();
    expect(normalizeOrderNumber("TT-7K3P9QMEXTRA")).toBeNull();
  });

  it("rejects input without the TT prefix", () => {
    expect(normalizeOrderNumber("XY-7K3P9QM")).toBeNull();
    expect(normalizeOrderNumber("7K3P9QM")).toBeNull();
  });

  it("rejects a UUID and empty input", () => {
    expect(
      normalizeOrderNumber("a1b2c3d4-1111-2222-3333-444455556666")
    ).toBeNull();
    expect(normalizeOrderNumber("")).toBeNull();
    expect(normalizeOrderNumber("   ")).toBeNull();
  });
});

describe("isOrderNumber", () => {
  it("is true for a generated reference and false otherwise", () => {
    expect(isOrderNumber(generateOrderNumber())).toBe(true);
    expect(isOrderNumber("a1b2c3d4-1111-2222-3333-444455556666")).toBe(false);
    expect(isOrderNumber("not-an-order")).toBe(false);
  });
});
