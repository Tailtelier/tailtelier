import { describe, it, expect, vi, beforeEach } from "vitest";
import { screen } from "@testing-library/react";
import { renderWithProviders } from "@/lib/test/intl-render";
import { OrderConversation } from "@/components/OrderConversation";

// The component delegates all behaviour to useOrderConversation; mock the hook
// so we can assert how each state renders without a server or timers.
const hook = vi.hoisted(() => ({ value: {} as Record<string, unknown> }));
vi.mock("@/lib/trpc/use-order-conversation", () => ({
  useOrderConversation: () => hook.value,
}));

const baseHook = {
  messages: [] as { id: string; sender: string; body: string }[],
  canMessage: true,
  canConfirm: true,
  sending: false,
  confirming: false,
  error: null as string | null,
  sendMessage: vi.fn(),
  confirm: vi.fn(),
};

function renderWith(overrides: Partial<typeof baseHook>) {
  hook.value = { ...baseHook, ...overrides };
  return renderWithProviders(
    <OrderConversation
      orderId="o1"
      initialStatus="pending"
      initialMessages={[]}
    />
  );
}

beforeEach(() => vi.clearAllMocks());

describe("OrderConversation", () => {
  it("shows the message input and confirm button while pending", () => {
    renderWith({ canMessage: true, canConfirm: true });
    expect(screen.getByLabelText("Message")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Confirm order" })
    ).toBeInTheDocument();
  });

  it("keeps the input but drops the confirm button once not pending", () => {
    renderWith({ canMessage: true, canConfirm: false });
    expect(screen.getByLabelText("Message")).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Confirm order" })
    ).not.toBeInTheDocument();
  });

  it("closes the conversation when terminal", () => {
    renderWith({ canMessage: false, canConfirm: false });
    expect(screen.queryByLabelText("Message")).not.toBeInTheDocument();
    expect(screen.getByText(/Conversation closed/i)).toBeInTheDocument();
  });

  it("renders messages with the right authorship label", () => {
    renderWith({
      messages: [
        { id: "1", sender: "customer", body: "Can you engrave 'Buddy'?" },
        { id: "2", sender: "studio", body: "Absolutely!" },
      ],
    });
    expect(screen.getByText("Can you engrave 'Buddy'?")).toBeInTheDocument();
    expect(screen.getByText("You")).toBeInTheDocument();
    expect(screen.getByText("Tailtelier studio")).toBeInTheDocument();
  });

  it("surfaces an error message", () => {
    renderWith({ error: "Could not send your message." });
    expect(
      screen.getByText("Could not send your message.")
    ).toBeInTheDocument();
  });

  it("shows the empty-state prompt when there are no messages", () => {
    renderWith({ messages: [] });
    expect(screen.getByText(/No messages yet/i)).toBeInTheDocument();
  });
});
