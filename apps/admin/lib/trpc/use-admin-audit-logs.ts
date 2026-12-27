"use client";

import { useCallback, useEffect, useState } from "react";
import { TRPCClientError } from "@trpc/client";
import type { AdminAuditAction } from "@tailtelier/shared/db/schema";
import { trpc } from "./client";

// A single audit log row as returned by the admin audit endpoints.
export type AdminAuditLogItem = Awaited<
  ReturnType<typeof trpc.admin.listAuditLogs.query>
>["logs"][number];

export type AdminAuditLogsQuery = {
  action: AdminAuditAction | null;
  search: string;
  page: number;
  pageSize: number;
};

type UseAdminAuditLogs = {
  logs: AdminAuditLogItem[];
  /** Total rows matching the current filters, across all pages. */
  total: number;
  /** Number of pages for the current filters (at least 1). */
  pageCount: number;
  loading: boolean;
  /** User-facing error from the last load, or null. */
  error: string | null;
  /** Re-run the query manually. */
  reload: () => Promise<void>;
};

// Loads a page of the studio-wide admin audit log for the given filters,
// owning fetch/loading/error state (mirrors `useAdminOrders`).
export function useAdminAuditLogs(
  query: AdminAuditLogsQuery
): UseAdminAuditLogs {
  const { action, search, page, pageSize } = query;
  const [logs, setLogs] = useState<AdminAuditLogItem[]>([]);
  const [total, setTotal] = useState(0);
  const [pageCount, setPageCount] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchPage = useCallback(async () => {
    const trimmed = search.trim();
    return trpc.admin.listAuditLogs.query({
      ...(action ? { action } : {}),
      ...(trimmed ? { search: trimmed } : {}),
      page,
      pageSize,
    });
  }, [action, search, page, pageSize]);

  const reload = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchPage();
      setLogs(data.logs);
      setTotal(data.total);
      setPageCount(data.pageCount);
    } catch (err) {
      setError(
        err instanceof TRPCClientError
          ? err.message
          : "Could not load audit logs."
      );
    } finally {
      setLoading(false);
    }
  }, [fetchPage]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    fetchPage()
      .then((data) => {
        if (cancelled) return;
        setLogs(data.logs);
        setTotal(data.total);
        setPageCount(data.pageCount);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(
          err instanceof TRPCClientError
            ? err.message
            : "Could not load audit logs."
        );
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [fetchPage]);

  return { logs, total, pageCount, loading, error, reload };
}
