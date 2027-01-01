import { expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { DEFAULT_CHAT_GREETING } from "@tailtelier/shared/orders/chat-greeting";

vi.mock("@/lib/trpc/client", () => ({
  trpc: {
    admin: {
      chatGreeting: { query: async () => DEFAULT_CHAT_GREETING },
      updateChatGreeting: { mutate: vi.fn() },
    },
  },
}));

import { AdminChatGreeting } from "./AdminChatGreeting";

it("previews the greeting at its phone width on a desktop screen", async () => {
  render(<AdminChatGreeting />);
  const bubble = await screen.findByTestId("preview-en");
  expect(window.getComputedStyle(bubble).maxWidth).toBe("94%");
});
