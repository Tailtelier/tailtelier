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
import { safeBlobPhotoUrl } from "@tailtelier/shared/safe-url";
import { AdminTopBar } from "@/components/AdminTopBar";
import {
  FulfillmentLegend,
  FulfillmentRail,
} from "@/components/FulfillmentRail";
import {
  AdminWorkbench,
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

const HeaderRow = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: 12px 20px;
  padding-bottom: 18px;
  border-bottom: 1px solid ${token.line};
`;

const Controls = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px 16px;
  margin: 18px 0 16px;
`;

const Filters = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
`;

const Chip = styled("button", {
  shouldForwardProp: (prop) => prop !== "active",
})<{ active: boolean }>`
  font-family: ${token.sans};
  font-size: 0.8rem;
  font-weight: 600;
  padding: 6px 12px;
  border-radius: ${token.radiusSm};
  cursor: pointer;
  border: 1px solid ${({ active }) => (active ? token.forest : token.line)};
  background: ${({ active }) => (active ? token.forest : token.card)};
  color: ${({ active }) => (active ? token.forestText : token.inkSoft)};
  transition: background 0.15s ease, border-color 0.15s ease, color 0.15s ease;

  &:hover {
    border-color: ${({ active }) => (active ? token.forestHover : token.sageLine)};
    color: ${({ active }) => (active ? token.forestText : token.forest)};
    background: ${({ active }) => (active ? token.forestHover : token.sage)};
  }

  &:focus-visible {
    outline: 2px solid ${token.forest};
    outline-offset: 2px;
  }
`;

const Search = styled.input`
  font-family: ${token.sans};
  font-size: 0.88rem;
  padding: 8px 12px;
  border-radius: ${token.radiusSm};
  border: 1px solid ${token.line};
  background: ${token.card};
  color: ${token.ink};
  min-width: 240px;
  flex: 0 1 280px;
  transition: border-color 0.15s ease, box-shadow 0.15s ease;

  &::placeholder {
    color: ${token.inkMuted};
  }

  &:hover {
    border-color: ${token.lineStrong};
  }

  &:focus {
    outline: none;
    border-color: ${token.forest};
    box-shadow: 0 0 0 3px rgba(21, 40, 34, 0.14);
  }

  ${mobile} {
    flex: 1 1 100%;
  }
`;

const TableWrap = styled.div`
  border: 1px solid ${token.line};
  border-radius: ${token.radius};
  overflow-x: auto;
  background: ${token.card};
  box-shadow: ${token.shadowSm};
`;

const Table = styled.table`
  width: 100%;
  border-collapse: collapse;
  font-size: 0.88rem;
`;

const Th = styled.th`
  text-align: left;
  font-family: ${token.mono};
  font-size: 0.68rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: ${token.inkSoft};
  padding: 11px 16px;
  background: ${token.bgSoft};
  border-bottom: 1px solid ${token.line};
  white-space: nowrap;

  &:last-of-type {
    text-align: right;
  }
`;

const Tr = styled.tr`
  cursor: pointer;
  transition: background 0.12s ease;

  &:not(:last-of-type) td {
    border-bottom: 1px solid ${token.line};
  }

  &:hover {
    background: ${token.sage};
  }

  &:focus-visible {
    outline: 2px solid ${token.forest};
    outline-offset: -2px;
    background: ${token.sage};
  }
`;

const Td = styled.td`
  padding: 12px 16px;
  color: ${token.inkSoft};
  font-variant-numeric: tabular-nums;
  vertical-align: middle;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 260px;

  &:last-of-type {
    text-align: right;
  }
`;

const RefCell = styled.div`
  display: flex;
  flex-direction: column;
  gap: 2px;
`;

const RefLink = styled(Link)`
  font-family: ${token.mono};
  font-size: 0.84rem;
  font-weight: 600;
  color: ${token.forest};
  text-decoration: none;
  border-radius: 3px;
  transition: color 0.15s ease;

  &:hover {
    text-decoration: underline;
    text-underline-offset: 3px;
  }

  &:focus-visible {
    outline: 2px solid ${token.forest};
    outline-offset: 2px;
  }
`;

const SubMeta = styled.span`
  font-family: ${token.mono};
  font-size: 0.72rem;
  color: ${token.inkMuted};
`;

const CommissionCell = styled.div`
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
`;

const Thumb = styled.span`
  width: 34px;
  height: 34px;
  border-radius: ${token.radiusSm};
  border: 1px solid ${token.line};
  background: ${token.bgSoft};
  flex-shrink: 0;
  overflow: hidden;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-family: ${token.mono};
  font-size: 0.68rem;
  font-weight: 600;
  color: ${token.inkSoft};

  img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
  }
`;

const CommissionText = styled.div`
  display: flex;
  flex-direction: column;
  min-width: 0;
  gap: 1px;

  strong {
    font-size: 0.84rem;
    font-weight: 600;
    color: ${token.ink};
    overflow: hidden;
    text-overflow: ellipsis;
  }

  span {
    font-size: 0.74rem;
    color: ${token.inkMuted};
    overflow: hidden;
    text-overflow: ellipsis;
  }
`;

const CustomerCell = styled.div`
  display: flex;
  flex-direction: column;
  min-width: 0;
  gap: 1px;

  strong {
    font-size: 0.84rem;
    font-weight: 500;
    color: ${token.ink};
    overflow: hidden;
    text-overflow: ellipsis;
  }

  span {
    font-size: 0.76rem;
    color: ${token.inkSoft};
    overflow: hidden;
    text-overflow: ellipsis;
  }
`;

const ModeTag = styled("span", {
  shouldForwardProp: (prop) => prop !== "preview",
})<{ preview: boolean }>`
  display: inline-flex;
  align-items: center;
  font-size: 0.74rem;
  font-weight: 600;
  padding: 3px 8px;
  border-radius: ${token.radiusSm};
  border: 1px solid ${({ preview }) => (preview ? token.sageLine : token.line)};
  background: ${({ preview }) => (preview ? token.sage : token.bgSoft)};
  color: ${({ preview }) => (preview ? token.forest : token.inkSoft)};
`;

const LifecycleCell = styled.div`
  display: inline-flex;
  align-items: center;
  gap: 10px;
`;

const MoneyText = styled.span`
  font-family: ${token.mono};
  font-size: 0.84rem;
  font-weight: 600;
  color: ${token.ink};
`;

const EmptySheet = styled.div`
  border: 1px solid ${token.line};
  border-radius: ${token.radius};
  background: ${token.card};
  padding: 32px 24px;
  text-align: center;
`;

const Pagination = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-top: 16px;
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
  font-size: 0.82rem;
  font-weight: 600;
  padding: 7px 14px;
  border-radius: ${token.radiusSm};
  cursor: pointer;
  border: 1px solid ${token.line};
  background: ${token.card};
  color: ${token.ink};
  transition: background 0.15s ease, border-color 0.15s ease;

  &:hover:not(:disabled) {
    background: ${token.sage};
    border-color: ${token.sageLine};
    color: ${token.forest};
  }

  &:focus-visible {
    outline: 2px solid ${token.forest};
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
    header: "Accession #",
    cell: ({ row, getValue }) => (
      <RefCell>
        <RefLink
          href={`/orders/${row.original.id}`}
          onClick={(e) => e.stopPropagation()}
        >
          {getValue()}
        </RefLink>
        <SubMeta>{formatDate(row.original.createdAt)}</SubMeta>
      </RefCell>
    ),
  }),
  columnHelper.display({
    id: "commission",
    header: "Commission",
    cell: ({ row }) => {
      const items = row.original.items ?? [];
      const first = items[0];
      const photoUrl = first ? safeBlobPhotoUrl(first.photoUrl) : null;
      const extraCount = Math.max(0, items.length - 1);
      return (
        <CommissionCell>
          <Thumb aria-hidden="true">
            {photoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={photoUrl} alt="" />
            ) : (
              (first?.name?.slice(0, 2).toUpperCase() ?? "TT")
            )}
          </Thumb>
          <CommissionText>
            <strong>
              {first
                ? `${first.name}${extraCount > 0 ? ` +${extraCount}` : ""}`
                : "Custom keepsake"}
            </strong>
            <span>
              {first?.metal ? `${first.metal} · ` : ""}
              Qty {items.reduce((sum, item) => sum + (item.quantity ?? 1), 0) || 1}
            </span>
          </CommissionText>
        </CommissionCell>
      );
    },
  }),
  columnHelper.accessor("email", {
    header: "Customer",
    cell: ({ row, getValue }) => {
      const name = row.original.shipping?.name;
      const email = getValue();
      return (
        <CustomerCell>
          {name && <strong>{name}</strong>}
          <span>{email ?? "—"}</span>
        </CustomerCell>
      );
    },
  }),
  columnHelper.accessor("designMode", {
    header: "Proofing",
    cell: (info) => {
      const preview = info.getValue() !== "skip";
      return (
        <ModeTag preview={preview}>
          {preview ? "Design with Us" : "Leave It to Us"}
        </ModeTag>
      );
    },
  }),
  columnHelper.accessor("status", {
    header: "Fulfillment Rail",
    cell: (info) => {
      const status = info.getValue();
      return (
        <LifecycleCell>
          <FulfillmentRail status={status} variant="compact" />
          <OrderStatusBadge status={status} />
        </LifecycleCell>
      );
    },
  }),
  columnHelper.display({
    id: "amount",
    header: "Total",
    cell: ({ row }) => (
      <MoneyText>
        {formatMoney(row.original.amountTotal, row.original.currency)}
      </MoneyText>
    ),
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

  const pendingOnPage = useMemo(
    () => orders.filter((order) => order.status === "pending").length,
    [orders]
  );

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
    <AdminWorkbench>
      <AdminTopBar
        userEmail={userEmail}
        queueSummary={{ total, pendingOnPage }}
      />
      <Container>
        <HeaderRow>
          <div>
            <PageTitle>Orders Ledger</PageTitle>
            <Subtle>
              Review portrait uploads, exchange studio proofs, and advance
              fulfillment across all five commission stages.
            </Subtle>
          </div>
          <FulfillmentLegend />
        </HeaderRow>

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
          <EmptySheet>
            <Subtle role="status">Loading…</Subtle>
          </EmptySheet>
        ) : orders.length === 0 ? (
          <EmptySheet>
            <Subtle>
              No orders
              {status ? " with this status" : ""}
              {search ? " match your search" : ""}.
            </Subtle>
          </EmptySheet>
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
    </AdminWorkbench>
  );
}
