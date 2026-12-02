import { describe, it, expect } from "vitest";
import {
  DEFAULT_DESIGN_MODE,
  DESIGN_MODE_METADATA_KEY,
  customerConfirmsDesign,
  readDesignLineIndex,
  isDesignMode,
  readDesignModeMetadata,
  toDesignMode,
} from "@/lib/orders/design-mode";

describe("design-mode", () => {
  it("defaults to design preview", () => {
    expect(DEFAULT_DESIGN_MODE).toBe("preview");
  });

  it("recognises only the two modes", () => {
    expect(isDesignMode("preview")).toBe(true);
    expect(isDesignMode("skip")).toBe(true);
    expect(isDesignMode("SKIP")).toBe(false);
    expect(isDesignMode(null)).toBe(false);
    expect(isDesignMode(undefined)).toBe(false);
  });

  it.each([null, undefined, "", "bogus", 1])(
    "coerces an unknown/legacy value (%s) to preview",
    (v) => {
      expect(toDesignMode(v)).toBe("preview");
    }
  );

  it("only design-preview orders are confirmed by the customer", () => {
    expect(customerConfirmsDesign("preview")).toBe(true);
    expect(customerConfirmsDesign("skip")).toBe(false);
    // Orders recorded before the option existed keep the customer step.
    expect(customerConfirmsDesign(undefined)).toBe(true);
  });

  it("reads the choice back out of Checkout Session metadata", () => {
    expect(
      readDesignModeMetadata({ [DESIGN_MODE_METADATA_KEY]: "skip" })
    ).toBe("skip");
    expect(
      readDesignModeMetadata({ [DESIGN_MODE_METADATA_KEY]: "preview" })
    ).toBe("preview");
    expect(readDesignModeMetadata({})).toBe("preview");
    expect(readDesignModeMetadata(null)).toBe("preview");
  });

  it("reads the design summary line index, ignoring junk", () => {
    expect(readDesignLineIndex({ design_line_index: "3" })).toBe(3);
    expect(readDesignLineIndex({ design_line_index: "x" })).toBeNull();
    expect(readDesignLineIndex({})).toBeNull();
    expect(readDesignLineIndex(null)).toBeNull();
  });
});
