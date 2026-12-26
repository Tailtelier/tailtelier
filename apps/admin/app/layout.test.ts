import { describe, it, expect, vi } from "vitest";

vi.mock("@/app/fonts", () => ({
  fontVariables: "mock-fonts",
}));

import { dynamic, metadata } from "@/app/layout";

describe("admin root layout", () => {
  it("forces dynamic rendering so admin pages are never statically prerendered", () => {
    expect(dynamic).toBe("force-dynamic");
  });

  it("instructs crawlers not to index, follow, or archive admin pages", () => {
    expect(metadata.robots).toEqual({
      index: false,
      follow: false,
      noarchive: true,
    });
  });
});
