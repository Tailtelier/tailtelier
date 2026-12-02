import { describe, it, expect } from "vitest";
import {
  DEFAULT_DESIGN_REVIEW,
  DESIGN_REVIEW_METADATA_KEY,
  customerConfirmsDesign,
  readDesignLineIndex,
  isDesignReview,
  readDesignReviewMetadata,
  toDesignReview,
} from "@/lib/orders/design-review";

describe("design-review", () => {
  it("defaults to design preview", () => {
    expect(DEFAULT_DESIGN_REVIEW).toBe("preview");
  });

  it("recognises only the two modes", () => {
    expect(isDesignReview("preview")).toBe(true);
    expect(isDesignReview("skip")).toBe(true);
    expect(isDesignReview("SKIP")).toBe(false);
    expect(isDesignReview(null)).toBe(false);
    expect(isDesignReview(undefined)).toBe(false);
  });

  it.each([null, undefined, "", "bogus", 1])(
    "coerces an unknown/legacy value (%s) to preview",
    (v) => {
      expect(toDesignReview(v)).toBe("preview");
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
      readDesignReviewMetadata({ [DESIGN_REVIEW_METADATA_KEY]: "skip" })
    ).toBe("skip");
    expect(
      readDesignReviewMetadata({ [DESIGN_REVIEW_METADATA_KEY]: "preview" })
    ).toBe("preview");
    expect(readDesignReviewMetadata({})).toBe("preview");
    expect(readDesignReviewMetadata(null)).toBe("preview");
  });

  it("reads the design summary line index, ignoring junk", () => {
    expect(readDesignLineIndex({ design_line_index: "3" })).toBe(3);
    expect(readDesignLineIndex({ design_line_index: "x" })).toBeNull();
    expect(readDesignLineIndex({})).toBeNull();
    expect(readDesignLineIndex(null)).toBeNull();
  });
});
