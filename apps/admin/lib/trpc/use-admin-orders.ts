"use client";

import { useCallback, useEffect, useState } from "react";
import { TRPCClientError } from "@trpc/client";
import type { OrderStatus } from "@tailtelier/shared/orders/status";
import { trpc } from "./client";

// A single order as returned by the admin list endpoint.
export type AdminOrder = NonNullable<
  Awaited<ReturnType<typeof trpc.admin.listOrders.query>>["orders"][number]
>;

// The filter/pagination inputs that drive a list query. `search` is sent only
// when non-empty; `page` is zero-based.
export type AdminOrdersQuery = {
  status: OrderStatus | null;
  search: string;
  page: number;
  pageSize: number;
};

type UseAdminOrders = {
  orders: AdminOrder[];
  /** Total rows matching the current filters, across all pages. */
  total: number;
  /** Number of pages for the current filters (at least 1). */
  pageCount: number;
  loading: boolean;
  /** User-facing error from the last load, or null. */
  error: string | null;
  /** Re-run the query (e.g. after a mutation elsewhere). */
  reload: () => Promise<void>;
};

// Loads a page of the admin order list for the given filters, owning the
// fetch/loading/error state. Bundled as a hook so the page component stays
// presentational and the data flow matches the rest of the app (cf.
// useOrderConversation). Re-fetches whenever any filter or page changes.
export function useAdminOrders(query: AdminOrdersQuery): UseAdminOrders {
  const { status, search, page, pageSize } = query;
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [total, setTotal] = useState(0);
  const [pageCount, setPageCount] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const trimmed = search.trim();
      const data = await trpc.admin.listOrders.query({
        ...(status ? { status } : {}),
        ...(trimmed ? { search: trimmed } : {}),
        page,
        pageSize,
      });
      setOrders(data.orders.filter((o): o is AdminOrder => o !== null));
      setTotal(data.total);
      setPageCount(data.pageCount);
    } catch (err) {
      setError(
        err instanceof TRPCClientError ? err.message : "Could not load orders."
      );
    } finally {
      setLoading(false);
    }
  }, [status, search, page, pageSize]);

  useEffect(() => {
    reload();
  }, [reload]);

  return { orders, total, pageCount, loading, error, reload };
}
