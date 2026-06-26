"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";
import Link from "next/link";
import styled from "@emotion/styled";
import { TRPCClientError } from "@trpc/client";
import { trpc } from "@/lib/trpc/client";
import { OrderStatusBadge } from "@/components/OrderStatusBadge";
import { TrackShipmentButton } from "@/components/TrackShipmentButton";
import { AdminTopBar } from "./AdminTopBar";
import {
  Button,
  Card,
  Container,
  ErrorText,
  PageTitle,
  Subtle,
  token,
  mobile,
} from "./ui";
import {
  ORDER_STATUS_LABELS,
  allowedTransitions,
  canMessage as statusCanMessage,
  type OrderStatus,
} from "@/lib/orders/status";
import { safeHttpUrl } from "@/lib/safe-url";

type OrderData = NonNullable<
  Awaited<ReturnType<typeof trpc.admin.getOrder.query>>["order"]
>;
type Message = Awaited<
  ReturnType<typeof trpc.admin.getOrder.query>
>["messages"][number];

const POLL_INTERVAL_MS = 3000;

const Grid = styled.div`
  display: grid;
  grid-template-columns: 1fr 1.1fr;
  gap: 24px;
  align-items: start;
  margin-top: 24px;

  ${mobile} {
    grid-template-columns: 1fr;
  }
`;

const Header = styled.header`
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
`;

const SectionTitle = styled.h2`
  font-family: ${token.serif};
  font-size: 1.15rem;
  font-weight: 600;
  margin: 0 0 14px;
`;

const Items = styled.ul`
  list-style: none;
  margin: 0 0 16px;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 10px;

  li {
    display: flex;
    justify-content: space-between;
    gap: 12px;
    font-size: 0.92rem;
    color: ${token.inkSoft};
  }
`;

// Left side of an order line: the uploaded photo thumbnail (when present) next
// to the item description.
const ItemMain = styled.div`
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
`;

// Thumbnail of the customer's uploaded photo, sized so the studio can actually
// see the pet, and linking to the full image to open or download the engraving
// source.
const ItemThumb = styled.a`
  display: block;
  flex-shrink: 0;
  width: 72px;
  height: 72px;
  border-radius: 10px;
  overflow: hidden;
  border: 1px solid ${token.line};
  transition: opacity 0.15s, border-color 0.15s;

  &:hover {
    opacity: 0.9;
    border-color: ${token.ink};
  }

  img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
  }
`;

const Total = styled.p`
  display: flex;
  justify-content: space-between;
  border-top: 1px solid ${token.line};
  padding-top: 12px;
  margin: 0;
  font-size: 0.95rem;

  strong {
    color: ${token.ink};
  }
`;

const Meta = styled.dl`
  margin: 16px 0 0;
  display: grid;
  grid-template-columns: auto 1fr;
  gap: 6px 16px;
  font-size: 0.88rem;

  dt {
    color: ${token.inkSoft};
  }
  dd {
    margin: 0;
    color: ${token.ink};
  }
`;

const Actions = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-top: 8px;
`;

const Log = styled.div`
  display: flex;
  flex-direction: column;
  gap: 10px;
  max-height: 360px;
  overflow-y: auto;
  padding: 4px;
  margin-bottom: 14px;
`;

const Bubble = styled.div<{ studio: boolean }>`
  align-self: ${({ studio }) => (studio ? "flex-end" : "flex-start")};
  max-width: 80%;
  background: ${({ studio }) => (studio ? token.ink : token.bgSoft)};
  color: ${({ studio }) => (studio ? "#fff" : token.ink)};
  border: 1px solid ${({ studio }) => (studio ? token.ink : token.line)};
  border-radius: 14px;
  padding: 10px 14px;

  span {
    display: block;
    font-size: 0.7rem;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    opacity: 0.7;
    margin-bottom: 4px;
  }
  p {
    margin: 0;
    font-size: 0.92rem;
    white-space: pre-wrap;
  }
`;

const InputRow = styled.form`
  display: flex;
  gap: 10px;

  input {
    flex: 1;
    font-family: ${token.sans};
    font-size: 0.95rem;
    padding: 10px 14px;
    border-radius: 12px;
    border: 1px solid ${token.line};
    background: ${token.bg};
    color: ${token.ink};
  }
`;

// Optional tracking-link input shown alongside the "Mark Shipped" action.
const TrackingField = styled.div`
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin: 4px 0 12px;

  label {
    font-size: 0.85rem;
    color: ${token.inkSoft};
  }
  input {
    font-family: ${token.sans};
    font-size: 0.95rem;
    padding: 10px 14px;
    border-radius: 12px;
    border: 1px solid ${token.line};
    background: ${token.bg};
    color: ${token.ink};
  }
`;

// Saved tracking link plus the edit form, shown once an order has shipped.
const TrackingEdit = styled.div`
  margin-top: 16px;
  display: flex;
  flex-direction: column;
  gap: 10px;

  a {
    font-size: 0.9rem;
    color: ${token.ink};
    word-break: break-all;
  }
`;

function formatMoney(amount: number | null, currency: string | null) {
  if (amount == null) return null;
  const value = (amount / 100).toFixed(2);
  return currency ? `${value} ${currency.toUpperCase()}` : `$${value}`;
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString(undefined, {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

export function AdminOrderDetail({ orderId }: { orderId: string }) {
  const [order, setOrder] = useState<OrderData | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [savingStatus, setSavingStatus] = useState(false);
  const [trackingInput, setTrackingInput] = useState("");
  const [trackingSeeded, setTrackingSeeded] = useState(false);
  const [savingTracking, setSavingTracking] = useState(false);
  const [resending, setResending] = useState(false);
  const [resendNotice, setResendNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const logRef = useRef<HTMLDivElement>(null);
  const prevCountRef = useRef(0);

  const status = order?.status ?? "";
  const open = statusCanMessage(status);

  const refresh = useCallback(async () => {
    try {
      const data = await trpc.admin.getOrder.query({ id: orderId });
      setOrder(data.order);
      setMessages(data.messages);
    } catch (err) {
      if (err instanceof TRPCClientError && err.data?.code === "NOT_FOUND") {
        setNotFound(true);
      }
      // Other errors are transient on a poll; surface only the first load below.
      throw err;
    }
  }, [orderId]);

  // Initial load.
  useEffect(() => {
    refresh()
      .catch(() => setError("Could not load this order."))
      .finally(() => setLoading(false));
  }, [refresh]);

  // Seed the tracking input from the order's saved link once, without clobbering
  // edits the admin makes while the page polls.
  useEffect(() => {
    if (order && !trackingSeeded) {
      setTrackingInput(order.trackingUrl ?? "");
      setTrackingSeeded(true);
    }
  }, [order, trackingSeeded]);

  // Live poll while the conversation is open, so studio sees customer replies
  // and any status change reflects without a manual reload.
  useEffect(() => {
    if (!open) return;
    const timer = setInterval(() => {
      refresh().catch(() => {
        // Ignore transient poll errors; the next tick retries.
      });
    }, POLL_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [open, refresh]);

  // Auto-scroll the log to the newest message only when one actually arrives.
  useEffect(() => {
    const log = logRef.current;
    const isNew = messages.length > prevCountRef.current;
    prevCountRef.current = messages.length;
    if (!log || !isNew) return;
    const nearBottom = log.scrollHeight - log.scrollTop - log.clientHeight < 80;
    if (nearBottom) log.scrollTop = log.scrollHeight;
  }, [messages]);

  async function handleSend(e: FormEvent) {
    e.preventDefault();
    const body = input.trim();
    if (!body || sending) return;
    setSending(true);
    setError(null);
    try {
      await trpc.admin.sendMessage.mutate({ id: orderId, body });
      setInput("");
      await refresh();
    } catch (err) {
      setError(
        err instanceof TRPCClientError ? err.message : "Could not send message."
      );
    } finally {
      setSending(false);
    }
  }

  async function changeStatus(next: OrderStatus) {
    if (savingStatus) return;
    setSavingStatus(true);
    setError(null);
    // Attach the tracking link only on the shipped transition, and only when one
    // was entered — the field is optional.
    const trackingUrl =
      next === "shipped" ? trackingInput.trim() || undefined : undefined;
    try {
      await trpc.admin.updateStatus.mutate({
        id: orderId,
        status: next,
        ...(trackingUrl ? { trackingUrl } : {}),
      });
      await refresh();
    } catch (err) {
      setError(
        err instanceof TRPCClientError
          ? err.message
          : "Could not update status."
      );
    } finally {
      setSavingStatus(false);
    }
  }

  async function resendConfirmation() {
    if (resending) return;
    setResending(true);
    setError(null);
    setResendNotice(null);
    try {
      const res = await trpc.admin.resendConfirmation.mutate({ id: orderId });
      setResendNotice(`Confirmation email sent to ${res.to}.`);
    } catch (err) {
      setError(
        err instanceof TRPCClientError
          ? err.message
          : "Could not send the confirmation email."
      );
    } finally {
      setResending(false);
    }
  }

  async function saveTracking(e: FormEvent) {
    e.preventDefault();
    if (savingTracking) return;
    setSavingTracking(true);
    setError(null);
    try {
      await trpc.admin.setTracking.mutate({
        id: orderId,
        // An empty field clears the link; otherwise send the trimmed URL.
        trackingUrl: trackingInput.trim() || null,
      });
      await refresh();
    } catch (err) {
      setError(
        err instanceof TRPCClientError
          ? err.message
          : "Could not save tracking link."
      );
    } finally {
      setSavingTracking(false);
    }
  }

  if (notFound) {
    return (
      <>
        <AdminTopBar />
        <Container>
          <PageTitle>Order not found</PageTitle>
          <Subtle>
            <Link href="/admin/orders">← Back to orders</Link>
          </Subtle>
        </Container>
      </>
    );
  }

  if (loading || !order) {
    return (
      <>
        <AdminTopBar />
        <Container>
          <Subtle>Loading…</Subtle>
        </Container>
      </>
    );
  }

  const total = formatMoney(order.amountTotal, order.currency);
  const nextStates = allowedTransitions(status);
  const ship = order.shipping?.address;

  return (
    <>
      <AdminTopBar />
      <Container>
        <Subtle>
          <Link href="/admin/orders">← Back to orders</Link>
        </Subtle>
        <Header style={{ marginTop: 12 }}>
          <div>
            <PageTitle>Order #{order.id.slice(0, 8)}</PageTitle>
            <Subtle>
              Placed {formatDate(order.createdAt)}
              {order.email ? ` · ${order.email}` : ""}
            </Subtle>
          </div>
          <OrderStatusBadge status={order.status} />
        </Header>

        {error && <ErrorText>{error}</ErrorText>}

        <Grid>
          <Card>
            <SectionTitle>Summary</SectionTitle>
            <Items>
              {order.items.map((item, i) => {
                const photoUrl = safeHttpUrl(item.photoUrl);
                return (
                <li key={i}>
                  <ItemMain>
                    {photoUrl && (
                      <ItemThumb
                        href={photoUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        title="View full size"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={photoUrl}
                          alt={item.photo ?? "Customer's uploaded photo"}
                        />
                      </ItemThumb>
                    )}
                    <span>
                      {item.name}
                      {item.metal ? ` · ${item.metal}` : ""} × {item.quantity}
                    </span>
                  </ItemMain>
                  <span>{formatMoney(item.unitAmount, order.currency)}</span>
                </li>
                );
              })}
            </Items>
            {total && (
              <Total>
                <span>Total</span>
                <strong>{total}</strong>
              </Total>
            )}
            {(order.shipping?.name || ship) && (
              <Meta>
                {order.shipping?.name && (
                  <>
                    <dt>Ship to</dt>
                    <dd>{order.shipping.name}</dd>
                  </>
                )}
                {ship && (
                  <>
                    <dt>Address</dt>
                    <dd>
                      {[
                        ship.line1,
                        ship.line2,
                        ship.city,
                        ship.state,
                        ship.postalCode,
                        ship.country,
                      ]
                        .filter(Boolean)
                        .join(", ")}
                    </dd>
                  </>
                )}
              </Meta>
            )}

            <SectionTitle style={{ marginTop: 24 }}>Status</SectionTitle>
            {nextStates.includes("shipped") && (
              <TrackingField>
                <label htmlFor="tracking">Tracking link (optional)</label>
                <input
                  id="tracking"
                  type="url"
                  inputMode="url"
                  value={trackingInput}
                  onChange={(e) => setTrackingInput(e.target.value)}
                  placeholder="https://carrier.example/track/…"
                  disabled={savingStatus}
                />
              </TrackingField>
            )}
            {nextStates.length === 0 ? (
              <Subtle>
                This order is {ORDER_STATUS_LABELS[status as OrderStatus] ?? status}
                {" "}— no further changes.
              </Subtle>
            ) : (
              <Actions>
                {nextStates.map((s) => (
                  <Button
                    key={s}
                    variant={s === "cancelled" ? "danger" : "primary"}
                    disabled={savingStatus}
                    onClick={() => changeStatus(s)}
                  >
                    {s === "cancelled"
                      ? "Cancel order"
                      : `Mark ${ORDER_STATUS_LABELS[s]}`}
                  </Button>
                ))}
              </Actions>
            )}

            {(status === "shipped" || status === "delivered") && (
              <TrackingEdit>
                <SectionTitle style={{ marginTop: 8, marginBottom: 0 }}>
                  Tracking
                </SectionTitle>
                {order.trackingUrl ? (
                  <TrackShipmentButton url={order.trackingUrl} variant="ghost" />
                ) : (
                  <Subtle>No tracking link yet.</Subtle>
                )}
                <InputRow onSubmit={saveTracking}>
                  <input
                    type="url"
                    inputMode="url"
                    value={trackingInput}
                    onChange={(e) => setTrackingInput(e.target.value)}
                    placeholder="Tracking link URL"
                    aria-label="Tracking link"
                    disabled={savingTracking}
                  />
                  <Button type="submit" disabled={savingTracking}>
                    Save
                  </Button>
                </InputRow>
              </TrackingEdit>
            )}

            <SectionTitle style={{ marginTop: 24 }}>
              Confirmation email
            </SectionTitle>
            {order.email ? (
              <>
                <Subtle>
                  Resend the order confirmation and receipt to {order.email}.
                </Subtle>
                <Actions>
                  <Button
                    variant="ghost"
                    disabled={resending}
                    onClick={resendConfirmation}
                  >
                    {resending ? "Sending…" : "Resend confirmation email"}
                  </Button>
                </Actions>
                {resendNotice && (
                  <Subtle role="status" style={{ color: token.ink }}>
                    {resendNotice}
                  </Subtle>
                )}
              </>
            ) : (
              <Subtle>No email address on file for this order.</Subtle>
            )}
          </Card>

          <Card>
            <SectionTitle>Conversation</SectionTitle>
            <Log ref={logRef} role="log" aria-live="polite">
              {messages.length === 0 ? (
                <Subtle>No messages yet.</Subtle>
              ) : (
                messages.map((m) => (
                  <Bubble key={m.id} studio={m.sender === "studio"}>
                    <span>{m.sender === "studio" ? "You (studio)" : "Customer"}</span>
                    <p>{m.body}</p>
                  </Bubble>
                ))
              )}
            </Log>
            {open ? (
              <InputRow onSubmit={handleSend}>
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Reply to the customer…"
                  aria-label="Reply"
                  disabled={sending}
                />
                <Button type="submit" disabled={sending || !input.trim()}>
                  Send
                </Button>
              </InputRow>
            ) : (
              <Subtle>
                Conversation closed — this order is {orderStatusWord(status)}.
              </Subtle>
            )}
          </Card>
        </Grid>
      </Container>
    </>
  );
}

function orderStatusWord(status: string) {
  return status === "cancelled" ? "cancelled" : "complete";
}
