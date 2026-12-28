import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { TRPCClientError } from "@trpc/client";
import { useOrderConversation } from "@/lib/trpc/use-order-conversation";

// The hook talks to the server only through the tRPC client; mock it so we can
// drive responses and assert the calls it makes.
const mockTrpc = vi.hoisted(() => ({
  orders: {
    messages: { query: vi.fn() },
    sendMessage: { mutate: vi.fn() },
    confirm: { mutate: vi.fn() },
  },
}));

vi.mock("@/lib/trpc/client", () => ({ trpc: mockTrpc }));

const base = {
  orderId: "order-1",
  initialMessages: [],
};

beforeEach(() => {
  vi.clearAllMocks();
  mockTrpc.orders.messages.query.mockResolvedValue({
    status: "pending",
    messages: [],
  });
});

afterEach(() => {
  vi.useRealTimers();
});

describe("useOrderConversation — gating", () => {
  it("opens messaging and confirmation while pending", () => {
    const { result } = renderHook(() =>
      useOrderConversation({ ...base, initialStatus: "pending" })
    );
    expect(result.current.canMessage).toBe(true);
    expect(result.current.canConfirm).toBe(true);
  });

  it("hides the customer confirm on a pending order that skipped design confirmation", () => {
    const { result } = renderHook(() =>
      useOrderConversation({
        ...base,
        initialStatus: "pending",
        customerConfirms: false,
      })
    );
    // Messaging stays open; only the customer approval step is skipped.
    expect(result.current.canMessage).toBe(true);
    expect(result.current.canConfirm).toBe(false);
  });

  it("keeps messaging open but hides confirm once confirmed", () => {
    const { result } = renderHook(() =>
      useOrderConversation({ ...base, initialStatus: "confirmed" })
    );
    expect(result.current.canMessage).toBe(true);
    expect(result.current.canConfirm).toBe(false);
  });

  it.each(["in_production", "shipped"])(
    "keeps messaging open mid-lifecycle (%s)",
    (status) => {
      const { result } = renderHook(() =>
        useOrderConversation({ ...base, initialStatus: status })
      );
      expect(result.current.canMessage).toBe(true);
      expect(result.current.canConfirm).toBe(false);
    }
  );

  it.each(["delivered", "cancelled"])(
    "closes messaging when terminal (%s)",
    (status) => {
      const { result } = renderHook(() =>
        useOrderConversation({ ...base, initialStatus: status })
      );
      expect(result.current.canMessage).toBe(false);
      expect(result.current.canConfirm).toBe(false);
    }
  );
});

describe("useOrderConversation — sendMessage", () => {
  it("ignores empty / whitespace input without calling the server", async () => {
    const { result } = renderHook(() =>
      useOrderConversation({ ...base, initialStatus: "pending" })
    );
    let returned: boolean | undefined;
    await act(async () => {
      returned = await result.current.sendMessage("   ");
    });
    expect(returned).toBe(false);
    expect(mockTrpc.orders.sendMessage.mutate).not.toHaveBeenCalled();
  });

  it("sends a trimmed body, refreshes, and reports success", async () => {
    mockTrpc.orders.sendMessage.mutate.mockResolvedValue({
      message: { id: "m1", sender: "customer", body: "hi" },
    });
    mockTrpc.orders.messages.query.mockResolvedValue({
      status: "pending",
      messages: [{ id: "m1", sender: "customer", body: "hi" }],
    });

    const { result } = renderHook(() =>
      useOrderConversation({ ...base, initialStatus: "pending" })
    );

    let returned: boolean | undefined;
    await act(async () => {
      returned = await result.current.sendMessage("  hi  ");
    });

    expect(returned).toBe(true);
    expect(mockTrpc.orders.sendMessage.mutate).toHaveBeenCalledWith({
      id: "order-1",
      body: "hi",
    });
    expect(result.current.messages).toHaveLength(1);
    expect(result.current.error).toBeNull();
  });

  it("sends a photo-only message (empty text, attachment present)", async () => {
    mockTrpc.orders.sendMessage.mutate.mockResolvedValue({
      message: {
        id: "m1",
        sender: "customer",
        body: "",
        photoUrl: "https://blob.example/pet.jpg",
      },
    });

    const { result } = renderHook(() =>
      useOrderConversation({ ...base, initialStatus: "pending" })
    );

    let returned: boolean | undefined;
    await act(async () => {
      returned = await result.current.sendMessage("", {
        url: "https://blob.example/pet.jpg",
        name: "pet.jpg",
      });
    });

    expect(returned).toBe(true);
    expect(mockTrpc.orders.sendMessage.mutate).toHaveBeenCalledWith({
      id: "order-1",
      body: "",
      photoUrl: "https://blob.example/pet.jpg",
      photo: "pet.jpg",
    });
  });

  it("does nothing with neither text nor a photo", async () => {
    const { result } = renderHook(() =>
      useOrderConversation({ ...base, initialStatus: "pending" })
    );
    let returned: boolean | undefined;
    await act(async () => {
      returned = await result.current.sendMessage("   ");
    });
    expect(returned).toBe(false);
    expect(mockTrpc.orders.sendMessage.mutate).not.toHaveBeenCalled();
  });

  it("surfaces a server error message and reports failure", async () => {
    mockTrpc.orders.sendMessage.mutate.mockRejectedValue(
      new TRPCClientError("This conversation is closed.")
    );

    const { result } = renderHook(() =>
      useOrderConversation({ ...base, initialStatus: "pending" })
    );

    let returned: boolean | undefined;
    await act(async () => {
      returned = await result.current.sendMessage("hello");
    });

    expect(returned).toBe(false);
    expect(result.current.error).toBe("This conversation is closed.");
  });
});

describe("useOrderConversation — confirm", () => {
  it("confirms and adopts the returned status", async () => {
    mockTrpc.orders.confirm.mutate.mockResolvedValue({ status: "confirmed" });

    const { result } = renderHook(() =>
      useOrderConversation({ ...base, initialStatus: "pending" })
    );

    await act(async () => {
      await result.current.confirm();
    });

    expect(mockTrpc.orders.confirm.mutate).toHaveBeenCalledWith({
      id: "order-1",
    });
    expect(result.current.status).toBe("confirmed");
    expect(result.current.canConfirm).toBe(false);
  });
});

describe("useOrderConversation — polling", () => {
  it("polls while open and reflects a status change", async () => {
    vi.useFakeTimers();
    mockTrpc.orders.messages.query.mockResolvedValue({
      status: "shipped",
      messages: [],
    });

    const { result } = renderHook(() =>
      useOrderConversation({ ...base, initialStatus: "pending" })
    );

    await act(async () => {
      await vi.advanceTimersByTimeAsync(3000);
    });

    expect(mockTrpc.orders.messages.query).toHaveBeenCalledWith({
      id: "order-1",
    });
    expect(result.current.status).toBe("shipped");
  });

  it("does not poll once the conversation is terminal", () => {
    vi.useFakeTimers();
    const { result } = renderHook(() =>
      useOrderConversation({ ...base, initialStatus: "delivered" })
    );

    vi.advanceTimersByTime(9000);
    expect(result.current.canMessage).toBe(false);
    expect(mockTrpc.orders.messages.query).not.toHaveBeenCalled();
  });
});
