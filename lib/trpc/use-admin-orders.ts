"use client";

import { useCallback, useEffect, useState } from "react";
import { TRPCClientError } from "@trpc/client";
import type { OrderStatus } from "@/lib/orders/status";
import { trpc } from "./client";

// A single order as returned by the admin list endpoint.
export type AdminOrder = NonNullable<
  Awaited<ReturnType<typeof trpc.admin.listOrders.query>>["orders"][number]
>;

type UseAdminOrders = {
  orders: AdminOrder[];
  loading: boolean;
  /** User-facing error from the last load, or null. */
  error: string | null;
  /** Re-run the query (e.g. after a mutation elsewhere). */
  reload: () => Promise<void>;
};

// Loads the admin order list for the given status filter (null = all), owning
// the fetch/loading/error state. Bundled as a hook so the page component stays
// presentational and the data flow matches the rest of the app (cf.
// useOrderConversation). Re-fetches whenever the filter changes.
export function useAdminOrders(status: OrderStatus | null): UseAdminOrders {
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await trpc.admin.listOrders.query(
        status ? { status } : undefined
      );
      setOrders(data.orders.filter((o): o is AdminOrder => o !== null));
    } catch (err) {
      setError(
        err instanceof TRPCClientError ? err.message : "Could not load orders."
      );
    } finally {
      setLoading(false);
    }
  }, [status]);

  useEffect(() => {
    reload();
  }, [reload]);

  return { orders, loading, error, reload };
}
