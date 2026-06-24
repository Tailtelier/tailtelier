import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, waitFor, act } from "@testing-library/react";
import { TRPCClientError } from "@trpc/client";
import { useAdminOrders } from "@/lib/trpc/use-admin-orders";

const mockTrpc = vi.hoisted(() => ({
  admin: { listOrders: { query: vi.fn() } },
}));

vi.mock("@/lib/trpc/client", () => ({ trpc: mockTrpc }));

const order = {
  id: "o1",
  email: "a@example.com",
  status: "pending",
  amountTotal: 4900,
  currency: "usd",
  items: [],
  shipping: null,
  createdAt: "2026-06-23T00:00:00.000Z",
};

beforeEach(() => {
  vi.clearAllMocks();
  mockTrpc.admin.listOrders.query.mockResolvedValue({ orders: [order] });
});

describe("useAdminOrders", () => {
  it("loads orders on mount and clears the loading flag", async () => {
    const { result } = renderHook(() => useAdminOrders(null));
    expect(result.current.loading).toBe(true);

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.orders).toHaveLength(1);
    expect(mockTrpc.admin.listOrders.query).toHaveBeenCalledWith(undefined);
  });

  it("passes the status filter through to the query", async () => {
    const { result } = renderHook(() => useAdminOrders("shipped"));
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(mockTrpc.admin.listOrders.query).toHaveBeenCalledWith({
      status: "shipped",
    });
  });

  it("drops null rows from the response", async () => {
    mockTrpc.admin.listOrders.query.mockResolvedValue({
      orders: [order, null],
    });
    const { result } = renderHook(() => useAdminOrders(null));
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.orders).toHaveLength(1);
  });

  it("surfaces a server error message", async () => {
    mockTrpc.admin.listOrders.query.mockRejectedValue(
      new TRPCClientError("Admin sign-in required.")
    );
    const { result } = renderHook(() => useAdminOrders(null));
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.error).toBe("Admin sign-in required.");
    expect(result.current.orders).toEqual([]);
  });

  it("re-queries when reload is called", async () => {
    const { result } = renderHook(() => useAdminOrders(null));
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(mockTrpc.admin.listOrders.query).toHaveBeenCalledTimes(1);

    await act(async () => {
      await result.current.reload();
    });
    expect(mockTrpc.admin.listOrders.query).toHaveBeenCalledTimes(2);
  });
});
