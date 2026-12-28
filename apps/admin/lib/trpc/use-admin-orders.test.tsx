import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, waitFor, act } from "@testing-library/react";
import { TRPCClientError } from "@trpc/client";
import {
  useAdminOrders,
  type AdminOrdersQuery,
} from "@/lib/trpc/use-admin-orders";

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

// A list response shaped like the paginated admin endpoint.
function listResponse(orders: unknown[], total = orders.length) {
  return {
    orders,
    total,
    page: 0,
    pageSize: 20,
    pageCount: Math.max(1, Math.ceil(total / 20)),
  };
}

const baseQuery: AdminOrdersQuery = {
  status: null,
  search: "",
  page: 0,
  pageSize: 20,
};

beforeEach(() => {
  vi.clearAllMocks();
  mockTrpc.admin.listOrders.query.mockResolvedValue(listResponse([order]));
});

describe("useAdminOrders", () => {
  it("loads orders on mount and clears the loading flag", async () => {
    const { result } = renderHook(() => useAdminOrders(baseQuery));
    expect(result.current.loading).toBe(true);

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.orders).toHaveLength(1);
    expect(result.current.total).toBe(1);
    expect(result.current.pageCount).toBe(1);
    expect(mockTrpc.admin.listOrders.query).toHaveBeenCalledWith({
      page: 0,
      pageSize: 20,
    });
  });

  it("passes the status filter through to the query", async () => {
    const { result } = renderHook(() =>
      useAdminOrders({ ...baseQuery, status: "shipped" })
    );
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(mockTrpc.admin.listOrders.query).toHaveBeenCalledWith({
      status: "shipped",
      page: 0,
      pageSize: 20,
    });
  });

  it("passes a trimmed search term and the page through to the query", async () => {
    const { result } = renderHook(() =>
      useAdminOrders({ ...baseQuery, search: "  ada@example.com  ", page: 2 })
    );
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(mockTrpc.admin.listOrders.query).toHaveBeenCalledWith({
      search: "ada@example.com",
      page: 2,
      pageSize: 20,
    });
  });

  it("omits an empty search term from the query", async () => {
    const { result } = renderHook(() =>
      useAdminOrders({ ...baseQuery, search: "   " })
    );
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(mockTrpc.admin.listOrders.query).toHaveBeenCalledWith({
      page: 0,
      pageSize: 20,
    });
  });

  it("drops null rows from the response", async () => {
    mockTrpc.admin.listOrders.query.mockResolvedValue(
      listResponse([order, null], 2)
    );
    const { result } = renderHook(() => useAdminOrders(baseQuery));
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.orders).toHaveLength(1);
  });

  it("surfaces a server error message", async () => {
    mockTrpc.admin.listOrders.query.mockRejectedValue(
      new TRPCClientError("Admin sign-in required.")
    );
    const { result } = renderHook(() => useAdminOrders(baseQuery));
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.error).toBe("Admin sign-in required.");
    expect(result.current.orders).toEqual([]);
  });

  it("re-queries when reload is called", async () => {
    const { result } = renderHook(() => useAdminOrders(baseQuery));
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(mockTrpc.admin.listOrders.query).toHaveBeenCalledTimes(1);

    await act(async () => {
      await result.current.reload();
    });
    expect(mockTrpc.admin.listOrders.query).toHaveBeenCalledTimes(2);
  });
});
