"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import styled from "@emotion/styled";
import { TRPCClientError } from "@trpc/client";
import { trpc } from "@/lib/trpc/client";
import { OrderStatusBadge } from "@/components/OrderStatusBadge";
import { AdminTopBar } from "@/components/admin/AdminTopBar";
import {
  Container,
  ErrorText,
  PageTitle,
  Subtle,
  token,
  mobile,
} from "@/components/admin/ui";
import {
  ORDER_STATUSES,
  ORDER_STATUS_LABELS,
  type OrderStatus,
} from "@/lib/orders/status";

type AdminOrder = NonNullable<
  Awaited<ReturnType<typeof trpc.admin.listOrders.query>>["orders"][number]
>;

const Filters = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin: 20px 0 24px;
`;

const Chip = styled.button<{ active: boolean }>`
  font-family: ${token.sans};
  font-size: 0.82rem;
  font-weight: 600;
  padding: 7px 14px;
  border-radius: 999px;
  cursor: pointer;
  border: 1px solid ${({ active }) => (active ? token.ink : token.line)};
  background: ${({ active }) => (active ? token.ink : "transparent")};
  color: ${({ active }) => (active ? "#fff" : token.inkSoft)};
`;

const List = styled.div`
  display: flex;
  flex-direction: column;
  gap: 10px;
`;

const Row = styled(Link)`
  display: grid;
  /* Fixed tracks (not fr/auto) so every row lines up: the status badge's width
     varies per row, and an auto/fr last track would otherwise rebalance the
     other columns differently on each line. Email flexes; the rest are fixed. */
  grid-template-columns: 104px minmax(0, 1fr) 128px 104px 168px;
  align-items: center;
  gap: 16px;

  /* The status badge is a grid item; without this it stretches to fill its
     track. Right-align it so the chips form a clean trailing column. */
  .order-status {
    justify-self: end;
  }
  padding: 16px 20px;
  background: ${token.card};
  border: 1px solid ${token.line};
  border-radius: 14px;
  text-decoration: none;
  color: ${token.ink};
  transition: border-color 0.15s ease, box-shadow 0.15s ease;

  &:hover {
    border-color: ${token.gold};
    box-shadow: ${token.shadowSm};
  }

  ${mobile} {
    grid-template-columns: 1fr auto;
    row-gap: 6px;
  }
`;

const Cell = styled.span`
  font-size: 0.9rem;
  color: ${token.inkSoft};
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

const Ref = styled.span`
  font-family: ${token.serif};
  font-weight: 600;
  color: ${token.ink};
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

export default function AdminOrdersPage() {
  const [status, setStatus] = useState<OrderStatus | null>(null);
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await trpc.admin.listOrders.query(
        status ? { status } : undefined
      );
      setOrders(data.orders.filter((o): o is AdminOrder => o !== null));
    } catch (err) {
      setError(
        err instanceof TRPCClientError
          ? err.message
          : "Could not load orders."
      );
    } finally {
      setLoading(false);
    }
  }, [status]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <>
      <AdminTopBar />
      <Container>
        <PageTitle>Orders</PageTitle>
        <Subtle>Manage statuses and chat with customers about their orders.</Subtle>

        <Filters>
          <Chip active={status === null} onClick={() => setStatus(null)}>
            All
          </Chip>
          {ORDER_STATUSES.map((s) => (
            <Chip key={s} active={status === s} onClick={() => setStatus(s)}>
              {ORDER_STATUS_LABELS[s]}
            </Chip>
          ))}
        </Filters>

        {error && <ErrorText>{error}</ErrorText>}

        {loading ? (
          <Subtle>Loading…</Subtle>
        ) : orders.length === 0 ? (
          <Subtle>No orders{status ? " with this status" : ""} yet.</Subtle>
        ) : (
          <List>
            {orders.map((o) => (
              <Row key={o.id} href={`/admin/orders/${o.id}`}>
                <Ref>#{o.id.slice(0, 8)}</Ref>
                <Cell>{o.email ?? "—"}</Cell>
                <Cell>{formatDate(o.createdAt)}</Cell>
                <Cell>{formatMoney(o.amountTotal, o.currency)}</Cell>
                <OrderStatusBadge status={o.status} />
              </Row>
            ))}
          </List>
        )}
      </Container>
    </>
  );
}
