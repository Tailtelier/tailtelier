import { describe, it, expect } from "vitest";
import { absoluteUrl, SITE_URL } from "./seo";

describe("absoluteUrl", () => {
  it("falls back to the production origin with no trailing slash", () => {
    expect(SITE_URL).toBe("https://tailtelier.com");
  });

  it("joins paths whether or not they have a leading slash", () => {
    expect(absoluteUrl("/shop")).toBe("https://tailtelier.com/shop");
    expect(absoluteUrl("shop")).toBe("https://tailtelier.com/shop");
  });

  it("defaults to the site root", () => {
    expect(absoluteUrl()).toBe("https://tailtelier.com/");
  });
});
