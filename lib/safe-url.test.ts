import { describe, it, expect } from "vitest";
import { safeHttpUrl } from "@/lib/safe-url";

describe("safeHttpUrl", () => {
  it("passes through http and https URLs", () => {
    expect(safeHttpUrl("https://example.com/a.png")).toBe(
      "https://example.com/a.png"
    );
    expect(safeHttpUrl("http://example.com/a.png")).toBe(
      "http://example.com/a.png"
    );
  });

  it("rejects dangerous schemes", () => {
    expect(safeHttpUrl("javascript:alert(document.cookie)")).toBeNull();
    expect(safeHttpUrl("JavaScript:alert(1)")).toBeNull();
    expect(safeHttpUrl("data:text/html,<script>alert(1)</script>")).toBeNull();
    expect(safeHttpUrl("vbscript:msgbox(1)")).toBeNull();
  });

  it("rejects unparseable or empty values", () => {
    expect(safeHttpUrl("not a url")).toBeNull();
    expect(safeHttpUrl("")).toBeNull();
    expect(safeHttpUrl(null)).toBeNull();
    expect(safeHttpUrl(undefined)).toBeNull();
  });
});
