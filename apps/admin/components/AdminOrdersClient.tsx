"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import styled from "@emotion/styled";
import {
  createColumnHelper,
  flexRender,
  getCoreRowModel,
  useReactTable,
} from "@tanstack/react-table";
import { OrderStatusBadge } from "@tailtelier/shared/ui/OrderStatusBadge";
import { AdminTopBar } from "@/components/AdminTopBar";
import {
  Container,
  ErrorText,
  PageTitle,
  Subtle,
  token,
  mobile,
} from "@/components/ui";
import {
  useAdminOrders,
  type AdminOrder,
} from "@/lib/trpc/use-admin-orders";
import {
  ORDER_STATUSES,
  ORDER_STATUS_LABELS,
  type OrderStatus,
} from "@tailtelier/shared/orders/status";

const PAGE_SIZE = 20;

const Controls = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  margin: 20px 0 24px;
`;

const Filters = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
`;

const Chip = styled("button", {
  shouldForwardProp: (prop) => prop !== "active",
})<{ active: boolean }>`
  font-family: ${token.sans};
  font-size: 0.82rem;
  font-weight: 600;
  padding: 7px 14px;
  border-radius: 999px;
  cursor: pointer;
  border: 1px solid ${({ active }) => (active ? token.ink : token.line)};
  background: ${({ active }) => (active ? token.ink : "transparent")};
  color: ${({ active }) => (active ? "#fff" : token.inkSoft)};
  transition: background 0.15s ease, border-color 0.15s ease, color 0.15s ease;

  &:hover {
    border-color: ${token.ink};
    color: ${({ active }) => (active ? "#fff" : token.ink)};
    background: ${({ active }) => (active ? "#1d1914" : token.bgSoft)};
  }

  &:focus-visible {
    outline: 2px solid ${token.gold};
    outline-offset: 2px;
  }
`;

const Search = styled.input`
  font-family: ${token.sans};
  font-size: 0.9rem;
  padding: 9px 14px;
  border-radius: 999px;
  border: 1px solid ${token.line};
  background: ${token.card};
  color: ${token.ink};
  min-width: 240px;
  flex: 0 1 280px;
  transition: border-color 0.15s ease, box-shadow 0.15s ease;

  &::placeholder {
    color: ${token.inkSoft};
  }

  &:hover {
    border-color: ${token.gold};
  }

  &:focus {
    outline: none;
    border-color: ${token.gold};
    box-shadow: 0 0 0 3px rgba(176, 141, 87, 0.28);
  }

  ${mobile} {
    flex: 1 1 100%;
  }
`;

const TableWrap = styled.div`
  border: 1px solid ${token.line};
  border-radius: 14px;
  overflow-x: auto;
  background: ${token.card};
`;

const Table = styled.table`
  width: 100%;
  border-collapse: collapse;
  font-size: 0.9rem;
`;

const Th = styled.th`
  text-align: left;
  font-family: ${token.sans};
  font-size: 0.72rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: ${token.inkSoft};
  padding: 14px 20px;
  background: ${token.bgSoft};
  border-bottom: 1px solid ${token.line};
  white-space: nowrap;

  &:last-of-type {
    text-align: right;
  }
`;

const Tr = styled.tr`
  cursor: pointer;
  transition: background 0.15s ease;

  &:not(:last-of-type) td {
    border-bottom: 1px solid ${token.line};
  }

  &:hover {
    background: ${token.bgSoft};
  }

  &:focus-visible {
    outline: 2px solid ${token.gold};
    outline-offset: -2px;
    background: ${token.bgSoft};
  }
`;

const Td = styled.td`
  padding: 16px 20px;
  color: ${token.inkSoft};
  font-variant-numeric: tabular-nums;
  vertical-align: middle;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 280px;

  &:last-of-type {
    text-align: right;
  }
`;

const RefLink = styled(Link)`
  font-family: ${token.serif};
  font-weight: 600;
  color: ${token.ink};
  text-decoration: none;
  border-radius: 4px;
  transition: color 0.15s ease;

  &:hover {
    color: ${token.goldDeep};
    text-decoration: underline;
    text-underline-offset: 3px;
  }

  &:focus-visible {
    outline: 2px solid ${token.gold};
    outline-offset: 2px;
  }
`;

const Pagination = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-top: 20px;
  flex-wrap: wrap;
  font-variant-numeric: tabular-nums;
`;

const Pager = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
`;

const PageButton = styled.button`
  font-family: ${token.sans};
  font-size: 0.85rem;
  font-weight: 600;
  padding: 8px 16px;
  border-radius: 999px;
  cursor: pointer;
  border: 1px solid ${token.line};
  background: ${token.card};
  color: ${token.ink};
  transition: background 0.15s ease, border-color 0.15s ease;

  &:hover:not(:disabled) {
    background: ${token.bgSoft};
    border-color: ${token.ink};
  }

  &:focus-visible {
    outline: 2px solid ${token.gold};
    outline-offset: 2px;
  }

  &:disabled {
    opacity: 0.45;
    cursor: default;
  }
`;

function formatMoney(amount: number | null, currency: string | null) {
  if (amount == null) return "—";
  const value = (amount / 100).toFixed(2);
  return currency ? `${value} ${currency.toUpperCase()}` : `$${value}`;
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

const columnHelper = createColumnHelper<AdminOrder>();

const columns = [
  columnHelper.accessor("orderNumber", {
    header: "Order",
    cell: ({ row, getValue }) => (
      <RefLink
        href={`/orders/${row.original.id}`}
        onClick={(e) => e.stopPropagation()}
      >
        {getValue()}
      </RefLink>
    ),
  }),
  columnHelper.accessor("email", {
    header: "Customer",
    cell: (info) => info.getValue() ?? "—",
  }),
  columnHelper.accessor("createdAt", {
    header: "Placed",
    cell: (info) => formatDate(info.getValue()),
  }),
  columnHelper.display({
    id: "amount",
    header: "Total",
    cell: ({ row }) =>
      formatMoney(row.original.amountTotal, row.original.currency),
  }),
  columnHelper.accessor("designMode", {
    header: "Design",
    cell: (info) => (info.getValue() === "skip" ? "Skipped" : "Preview"),
  }),
  columnHelper.accessor("status", {
    header: "Status",
    cell: (info) => <OrderStatusBadge status={info.getValue()} />,
  }),
];

export function AdminOrdersClient({ userEmail }: { userEmail: string }) {
  const router = useRouter();
  const [status, setStatus] = useState<OrderStatus | null>(null);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);

  // Debounce the search box so we don't fire a query on every keystroke. The
  // committed `search` value (and a reset to the first page) lands 300ms after
  // typing stops.
  useEffect(() => {
    const id = setTimeout(() => {
      setSearch(searchInput);
      setPage(0);
    }, 300);
    return () => clearTimeout(id);
  }, [searchInput]);

  const { orders, total, pageCount, loading, error } = useAdminOrders({
    status,
    search,
    page,
    pageSize: PAGE_SIZE,
  });

  const table = useReactTable({
    data: orders,
    columns,
    getCoreRowModel: getCoreRowModel(),
    // Pagination is handled server-side, so the table renders the current page
    // verbatim and we drive page changes through our own controls.
    manualPagination: true,
    pageCount,
  });

  // Reset to the first page whenever the status filter changes so a high page
  // index from one filter doesn't carry into another with fewer results.
  function selectStatus(next: OrderStatus | null) {
    setStatus(next);
    setPage(0);
  }

  const rangeLabel = useMemo(() => {
    if (total === 0) return "0 orders";
    const start = page * PAGE_SIZE + 1;
    const end = Math.min(total, start + orders.length - 1);
    return `${start}–${end} of ${total}`;
  }, [page, total, orders.length]);

  return (
    <>
      <AdminTopBar userEmail={userEmail} />
      <Container>
        <PageTitle>Orders</PageTitle>
        <Subtle>Manage statuses and chat with customers about their orders.</Subtle>

        <Controls>
          <Filters role="group" aria-label="Filter by order status">
            <Chip
              type="button"
              active={status === null}
              aria-pressed={status === null}
              onClick={() => selectStatus(null)}
            >
              All
            </Chip>
            {ORDER_STATUSES.map((s) => (
              <Chip
                key={s}
                type="button"
                active={status === s}
                aria-pressed={status === s}
                onClick={() => selectStatus(s)}
              >
                {ORDER_STATUS_LABELS[s]}
              </Chip>
            ))}
          </Filters>
          <Search
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search by email or order #"
            aria-label="Search orders by email or order number"
          />
        </Controls>

        {error && <ErrorText role="alert">{error}</ErrorText>}

        {loading ? (
          <Subtle role="status">Loading…</Subtle>
        ) : orders.length === 0 ? (
          <Subtle>
            No orders
            {status ? " with this status" : ""}
            {search ? " match your search" : ""}.
          </Subtle>
        ) : (
          <>
            <TableWrap>
              <Table>
                <thead>
                  {table.getHeaderGroups().map((headerGroup) => (
                    <tr key={headerGroup.id}>
                      {headerGroup.headers.map((header) => (
                        <Th key={header.id}>
                          {flexRender(
                            header.column.columnDef.header,
                            header.getContext()
                          )}
                        </Th>
                      ))}
                    </tr>
                  ))}
                </thead>
                <tbody>
                  {table.getRowModel().rows.map((row) => (
                    <Tr
                      key={row.id}
                      tabIndex={0}
                      onClick={() =>
                        router.push(`/orders/${row.original.id}`)
                      }
                      onKeyDown={(e) => {
                        if (e.target !== e.currentTarget) return;
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          router.push(`/orders/${row.original.id}`);
                        }
                      }}
                    >
                      {row.getVisibleCells().map((cell) => (
                        <Td key={cell.id}>
                          {flexRender(
                            cell.column.columnDef.cell,
                            cell.getContext()
                          )}
                        </Td>
                      ))}
                    </Tr>
                  ))}
                </tbody>
              </Table>
            </TableWrap>

            <Pagination>
              <Subtle>{rangeLabel}</Subtle>
              <Pager>
                <PageButton
                  type="button"
                  onClick={() => setPage((p) => Math.max(0, p - 1))}
                  disabled={page === 0}
                >
                  Previous
                </PageButton>
                <Subtle>
                  Page {page + 1} of {pageCount}
                </Subtle>
                <PageButton
                  type="button"
                  onClick={() =>
                    setPage((p) => Math.min(pageCount - 1, p + 1))
                  }
                  disabled={page >= pageCount - 1}
                >
                  Next
                </PageButton>
              </Pager>
            </Pagination>
          </>
        )}
      </Container>
    </>
  );
}
