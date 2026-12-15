import { describe, it, expect } from "vitest";
import { render } from "@testing-library/react";
import { MessageText } from "@/components/MessageText";

describe("MessageText", () => {
  it("splits blank-line-separated blocks into paragraphs, keeping single line breaks and emojis", () => {
    const { container } = render(
      <MessageText body={"Hi! 👋\n\nWe can personalize:\n• Tag shape\n• Handwritten text\n\nShare ideas 🐾"} />
    );
    const paras = Array.from(container.querySelectorAll("p")).map((p) => p.textContent);
    expect(paras).toEqual([
      "Hi! 👋",
      "We can personalize:\n• Tag shape\n• Handwritten text",
      "Share ideas 🐾",
    ]);
  });

  it("renders a single-line message as one paragraph", () => {
    const { container } = render(<MessageText body="Looks great!" />);
    expect(container.querySelectorAll("p")).toHaveLength(1);
  });
});
