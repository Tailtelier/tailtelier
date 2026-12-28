import { describe, it, expect, vi, beforeEach } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { IntlCartWrapper, renderWithProviders } from "@/lib/test/intl-render";
import { OrderConversation } from "@/components/OrderConversation";
import { OrderProgress } from "@/components/OrderProgress";
import { OrderStatusProvider } from "@/components/context/OrderStatusContext";

// The component delegates all behaviour to useOrderConversation; mock the hook
// so we can assert how each state renders without a server or timers.
const hook = vi.hoisted(() => ({ value: {} as Record<string, unknown> }));
vi.mock("@/lib/trpc/use-order-conversation", () => ({
  useOrderConversation: () => hook.value,
}));

const baseHook = {
  status: "pending",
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
      screen.getByRole("button", { name: "Confirm design" })
    ).toBeInTheDocument();
  });

  it("keeps the input but drops the confirm button once not pending", () => {
    renderWith({ canMessage: true, canConfirm: false });
    expect(screen.getByLabelText("Message")).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Confirm design" })
    ).not.toBeInTheDocument();
  });

  it("closes the conversation when terminal", () => {
    renderWith({ canMessage: false, canConfirm: false });
    expect(screen.queryByLabelText("Message")).not.toBeInTheDocument();
    expect(screen.getByText(/Conversation closed/i)).toBeInTheDocument();
    expect(screen.queryByText(/Not a live chat/i)).not.toBeInTheDocument();
  });

  it("shows the not-real-time notice while the thread is open", () => {
    renderWith({ canMessage: true });
    expect(screen.getByText(/Not a live chat/i)).toBeInTheDocument();
  });

  it("renders the heading and lead inside the panel", () => {
    renderWith({ canConfirm: true });
    expect(
      screen.getByRole("heading", { name: "Confirm your design" })
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Chat with our studio about engraving details/)
    ).toBeInTheDocument();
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

  it("keeps a message's line breaks and emojis", () => {
    const body = "Hi! 🐾\n\n🏷️ Tag shape";
    renderWith({ messages: [{ id: "g", sender: "studio", body }] });
    const text = screen.getByText(/Tag shape/);
    expect(text.textContent).toBe(body);
    expect(text).toHaveStyle({ whiteSpace: "pre-wrap" });
  });

  it("shows the empty-state prompt when there are no messages", () => {
    renderWith({ messages: [] });
    expect(screen.getByText(/No messages yet/i)).toBeInTheDocument();
  });

  it("moves the page's stepper on when the design is confirmed", () => {
    const confirm = vi.fn();
    hook.value = { ...baseHook, confirm };
    const page = () => (
      <OrderStatusProvider initialStatus="pending">
        <OrderProgress status="pending" />
        <OrderConversation orderId="o1" initialStatus="pending" initialMessages={[]} />
      </OrderStatusProvider>
    );
    const { rerender } = render(page(), { wrapper: IntlCartWrapper });
    expect(screen.getByRole("listitem", { current: "step" })).toHaveTextContent(
      "Design & Chat"
    );

    fireEvent.click(screen.getByRole("button", { name: "Confirm design" }));
    expect(confirm).toHaveBeenCalled();

    // The hook reports the confirmed status; the stepper follows.
    hook.value = { ...baseHook, status: "confirmed", canConfirm: false, confirm };
    rerender(page());
    expect(screen.getByRole("listitem", { current: "step" })).toHaveTextContent(
      "Design Confirmed"
    );
  });

  it("switches the heading as the design is confirmed and made", () => {
    const props = { orderId: "o1", initialStatus: "pending", initialMessages: [] };
    hook.value = { ...baseHook, canConfirm: true };
    const { rerender } = render(<OrderConversation {...props} />, {
      wrapper: IntlCartWrapper,
    });
    expect(screen.getByRole("heading", { name: "Confirm your design" })).toBeInTheDocument();

    hook.value = { ...baseHook, status: "confirmed", canConfirm: false };
    rerender(<OrderConversation {...props} />);
    expect(
      screen.getByRole("heading", { name: "Your piece is in our crafting queue" })
    ).toBeInTheDocument();

    hook.value = { ...baseHook, status: "in_production", canConfirm: false };
    rerender(<OrderConversation {...props} />);
    expect(screen.getByRole("heading", { name: "Conversation" })).toBeInTheDocument();
  });

  it("tells skip orders there's nothing to approve until production", () => {
    const props = {
      orderId: "o1",
      initialStatus: "confirmed",
      initialMessages: [],
      customerConfirms: false,
    };
    hook.value = { ...baseHook, status: "confirmed", canConfirm: false };
    const { rerender } = render(<OrderConversation {...props} />, {
      wrapper: IntlCartWrapper,
    });
    expect(screen.getByText(/nothing for you to approve/)).toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { name: "Your piece is in our crafting queue" })
    ).not.toBeInTheDocument();

    hook.value = { ...baseHook, status: "in_production", canConfirm: false };
    rerender(<OrderConversation {...props} />);
    expect(screen.queryByText(/nothing for you to approve/)).not.toBeInTheDocument();
  });
});
