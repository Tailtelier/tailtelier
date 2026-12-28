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
import { uploadPhoto } from "@tailtelier/shared/storage-client";
import { PaperclipIcon } from "@tailtelier/shared/ui/PaperclipIcon";
import { OrderStatusBadge } from "@tailtelier/shared/ui/OrderStatusBadge";
import { TrackShipmentButton } from "@tailtelier/shared/ui/TrackShipmentButton";
import { AdminTopBar } from "./AdminTopBar";
import { AuditTrailList, type AuditTrailEntry } from "./AuditTrailList";
import { FulfillmentRail } from "./FulfillmentRail";
import {
  AdminWorkbench,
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
} from "@tailtelier/shared/orders/status";
import { safeBlobPhotoUrl } from "@tailtelier/shared/safe-url";

type OrderData = NonNullable<
  Awaited<ReturnType<typeof trpc.admin.getOrder.query>>["order"]
>;
type Message = Awaited<
  ReturnType<typeof trpc.admin.getOrder.query>
>["messages"][number];

const POLL_INTERVAL_MS = 3000;

// Where studio-attached conversation photos land within the Blob store (mirrors
// the prefix in OrderConversation so both sides share one folder).
const PHOTO_PATH_PREFIX = "conversation-photos";

type UploadState = "idle" | "uploading" | "done" | "error";

const BackLink = styled(Link)`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-family: ${token.mono};
  font-size: 0.76rem;
  font-weight: 500;
  color: ${token.inkSoft};
  margin-bottom: 10px;
  transition: color 0.15s ease;

  &:hover {
    color: ${token.forest};
  }
`;

const Grid = styled.div`
  display: grid;
  grid-template-columns: 1fr 1.15fr;
  gap: 20px;
  align-items: start;
  margin-top: 20px;

  ${mobile} {
    grid-template-columns: 1fr;
  }
`;

const AuditCard = styled(Card)`
  margin-top: 20px;
`;

const AuditHeader = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px 16px;
  margin-bottom: 14px;
`;

const AuditMeta = styled.div`
  display: flex;
  align-items: center;
  gap: 10px;
  font-family: ${token.mono};
  font-size: 0.78rem;
  font-variant-numeric: tabular-nums;
  color: ${token.inkSoft};
`;

const AppendOnlyTag = styled.span`
  font-family: ${token.mono};
  font-size: 0.68rem;
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: ${token.forest};
  background: ${token.sage};
  border: 1px solid ${token.sageLine};
  border-radius: ${token.radiusSm};
  padding: 3px 8px;
`;

const Header = styled.header`
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
`;

const AccessionCode = styled.span`
  font-family: ${token.mono};
  letter-spacing: -0.01em;
`;

const SectionTitle = styled.h2`
  font-family: ${token.sans};
  font-size: 0.98rem;
  font-weight: 600;
  letter-spacing: -0.01em;
  color: ${token.ink};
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
    align-items: center;
    gap: 12px;
    font-size: 0.88rem;
    font-variant-numeric: tabular-nums;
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
  width: 64px;
  height: 64px;
  border-radius: ${token.radiusSm};
  overflow: hidden;
  border: 1px solid ${token.line};
  transition: opacity 0.15s, border-color 0.15s;

  &:hover {
    opacity: 0.92;
    border-color: ${token.forest};
  }

  &:focus-visible {
    outline: 2px solid ${token.forest};
    outline-offset: 2px;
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
  font-size: 0.92rem;
  font-variant-numeric: tabular-nums;

  strong {
    font-family: ${token.mono};
    color: ${token.ink};
  }
`;

const Meta = styled.dl`
  margin: 16px 0 0;
  display: grid;
  grid-template-columns: auto 1fr;
  gap: 6px 16px;
  font-size: 0.86rem;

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
  gap: 8px;
  margin-top: 8px;
`;

const Log = styled.div`
  display: flex;
  flex-direction: column;
  gap: 10px;
  max-height: 380px;
  overflow-y: auto;
  padding: 4px;
  margin-bottom: 14px;
`;

const Bubble = styled("div", {
  shouldForwardProp: (prop) => prop !== "studio",
})<{ studio: boolean }>`
  align-self: ${({ studio }) => (studio ? "flex-end" : "flex-start")};
  max-width: 82%;
  background: ${({ studio }) => (studio ? token.forest : token.bgSoft)};
  color: ${({ studio }) => (studio ? token.forestText : token.ink)};
  border: 1px solid ${({ studio }) => (studio ? token.forest : token.line)};
  border-radius: ${token.radius};
  padding: 10px 13px;

  span {
    display: block;
    font-family: ${token.mono};
    font-size: 0.66rem;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    opacity: 0.72;
    margin-bottom: 4px;
  }
  p {
    margin: 0;
    font-size: 0.9rem;
    white-space: pre-wrap;
  }
`;

// A photo attached to a message: thumbnail linking to the full-size image.
const BubbleImage = styled.a`
  display: block;
  margin-top: 6px;
  border-radius: ${token.radiusSm};
  overflow: hidden;
  line-height: 0;

  &:first-child {
    margin-top: 0;
  }

  img {
    display: block;
    max-width: min(220px, 100%);
    max-height: 220px;
    width: auto;
    height: auto;
    border-radius: ${token.radiusSm};
  }
`;

// Vertical wrapper for the optional pending-photo preview above the composer.
const Composer = styled.div`
  display: flex;
  flex-direction: column;
  gap: 10px;
`;

const InputRow = styled.form`
  position: relative;
  display: flex;
  gap: 8px;

  input:not([type="file"]) {
    flex: 1;
    min-width: 0;
    font-family: ${token.sans};
    font-size: 0.9rem;
    padding: 9px 12px;
    border-radius: ${token.radiusSm};
    border: 1px solid ${token.line};
    background: ${token.card};
    color: ${token.ink};
    transition: border-color 0.15s ease, box-shadow 0.15s ease;
  }

  input:not([type="file"]):hover:not(:disabled) {
    border-color: ${token.lineStrong};
  }

  input:not([type="file"]):focus {
    outline: none;
    border-color: ${token.forest};
    box-shadow: 0 0 0 3px rgba(21, 40, 34, 0.14);
  }
`;

// Visually hidden instead of `display: none` so keyboard users can tab to the
// file picker trigger and see a clear focus ring on the adjacent Attach label.
const AttachInput = styled.input`
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
`;

// "Attach a photo" button — a <label htmlFor> over the hidden file input.
const Attach = styled.label`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  width: 40px;
  border: 1px solid ${token.line};
  border-radius: ${token.radiusSm};
  background: ${token.bgSoft};
  color: ${token.inkSoft};
  cursor: pointer;
  font-size: 1.1rem;
  line-height: 1;
  transition: border-color 0.15s, color 0.15s, background 0.15s;

  &:hover {
    border-color: ${token.sageLine};
    background: ${token.sage};
    color: ${token.forest};
  }

  input[type="file"]:focus-visible + & {
    outline: 2px solid ${token.forest};
    outline-offset: 2px;
    border-color: ${token.forest};
    color: ${token.ink};
  }

  &[aria-disabled="true"] {
    opacity: 0.5;
    pointer-events: none;
  }
`;

// Preview chip for a chosen-but-unsent photo.
const Pending = styled.div`
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 10px;
  border: 1px solid ${token.line};
  border-radius: ${token.radiusSm};
  background: ${token.bgSoft};

  img {
    width: 44px;
    height: 44px;
    flex-shrink: 0;
    object-fit: cover;
    border-radius: ${token.radiusSm};
    border: 1px solid ${token.line};
  }

  .meta {
    display: flex;
    flex-direction: column;
    min-width: 0;
    flex: 1;
    font-size: 0.78rem;
    color: ${token.inkSoft};
  }

  .meta strong {
    font-weight: 600;
    color: ${token.ink};
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .meta span[data-state="done"] {
    color: ${token.success};
    font-weight: 500;
  }

  .meta span[data-state="error"] {
    color: ${token.danger};
  }

  button {
    flex-shrink: 0;
    background: none;
    border: none;
    cursor: pointer;
    font-family: ${token.sans};
    font-size: 0.78rem;
    color: ${token.inkSoft};
    text-decoration: underline;
    text-underline-offset: 3px;
    transition: color 0.15s ease;
  }

  button:hover {
    color: ${token.danger};
  }

  button:focus-visible {
    outline: 2px solid ${token.forest};
    outline-offset: 2px;
    border-radius: 3px;
  }
`;

// Optional tracking-link input shown alongside the "Mark Shipped" action.
const TrackingField = styled.div`
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin: 4px 0 12px;

  label {
    font-size: 0.82rem;
    font-weight: 600;
    color: ${token.inkSoft};
  }
  input {
    font-family: ${token.sans};
    font-size: 0.9rem;
    padding: 9px 12px;
    border-radius: ${token.radiusSm};
    border: 1px solid ${token.line};
    background: ${token.card};
    color: ${token.ink};
    transition: border-color 0.15s ease, box-shadow 0.15s ease;
  }

  input:hover:not(:disabled) {
    border-color: ${token.lineStrong};
  }

  input:focus {
    outline: none;
    border-color: ${token.forest};
    box-shadow: 0 0 0 3px rgba(21, 40, 34, 0.14);
  }
`;

// Saved tracking link plus the edit form, shown once an order has shipped.
const TrackingEdit = styled.div`
  margin-top: 16px;
  display: flex;
  flex-direction: column;
  gap: 10px;

  a {
    font-size: 0.88rem;
    color: ${token.forest};
    word-break: break-all;
  }
`;

// Inline confirmation shown when the studio clicks "Cancel order" — a deliberate
// step (cancellation is irreversible and may issue a refund) rather than a
// one-click action.
const CancelPanel = styled.div`
  margin-top: 8px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 14px 16px;
  border-radius: ${token.radius};
  border: 1px solid ${token.dangerLine};
  background: ${token.dangerBg};

  p {
    margin: 0;
    font-size: 0.86rem;
    color: ${token.inkSoft};
  }

  label {
    display: flex;
    align-items: flex-start;
    gap: 8px;
    font-size: 0.88rem;
    color: ${token.ink};
  }

  input[type="checkbox"] {
    margin-top: 2px;
    accent-color: ${token.danger};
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

export function AdminOrderDetail({
  orderId,
  userEmail,
}: {
  orderId: string;
  userEmail?: string;
}) {
  const [order, setOrder] = useState<OrderData | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditTrailEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [uploadState, setUploadState] = useState<UploadState>("idle");
  const [savingStatus, setSavingStatus] = useState(false);
  const [confirmingCancel, setConfirmingCancel] = useState(false);
  const [refundChecked, setRefundChecked] = useState(true);
  const [cancelling, setCancelling] = useState(false);
  const [cancelNotice, setCancelNotice] = useState<string | null>(null);
  const [trackingInput, setTrackingInput] = useState("");
  const [trackingSeeded, setTrackingSeeded] = useState(false);
  const [savingTracking, setSavingTracking] = useState(false);
  const [resending, setResending] = useState(false);
  const [resendNotice, setResendNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const logRef = useRef<HTMLDivElement>(null);
  const prevCountRef = useRef(0);
  // Latest selection + its in-flight upload, mirroring the customer composer.
  const latestSelection = useRef<File | null>(null);
  const uploadRef = useRef<{
    file: File;
    promise: Promise<string | null>;
  } | null>(null);

  const status = order?.status ?? "";
  const open = statusCanMessage(status);

  const refresh = useCallback(async () => {
    try {
      const data = await trpc.admin.getOrder.query({ id: orderId });
      setOrder(data.order);
      setMessages(data.messages);
      setAuditLogs(data.auditLogs);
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
    if (!nearBottom) return;
    const scrollToBottom = () => {
      log.scrollTop = log.scrollHeight;
    };
    scrollToBottom();
    // A message with a photo grows the log only once its image loads, which
    // happens after this effect runs — so the first scroll lands above the new
    // image. Re-pin to the bottom as each not-yet-loaded image settles.
    const pending = Array.from(log.querySelectorAll("img")).filter(
      (img) => !img.complete,
    );
    if (pending.length === 0) return;
    pending.forEach((img) => {
      img.addEventListener("load", scrollToBottom);
      img.addEventListener("error", scrollToBottom);
    });
    return () => {
      pending.forEach((img) => {
        img.removeEventListener("load", scrollToBottom);
        img.removeEventListener("error", scrollToBottom);
      });
    };
  }, [messages]);

  // Revoke the previous preview object URL when it changes or on unmount.
  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const selected = e.target.files?.[0] ?? null;
    e.target.value = ""; // allow re-picking the same file later
    if (!selected) return;

    setPreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return URL.createObjectURL(selected);
    });
    setFile(selected);
    setPhotoUrl(null);
    setUploadState("uploading");
    latestSelection.current = selected;

    const promise = uploadPhoto(selected, PHOTO_PATH_PREFIX);
    uploadRef.current = { file: selected, promise };
    promise.then((url) => {
      if (latestSelection.current !== selected) return;
      setPhotoUrl(url);
      setUploadState(url ? "done" : "error");
    });
  }

  function clearPhoto() {
    setPreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
    setFile(null);
    setPhotoUrl(null);
    setUploadState("idle");
    latestSelection.current = null;
    uploadRef.current = null;
  }

  async function handleSend(e: FormEvent) {
    e.preventDefault();
    if (sending) return;
    const body = input.trim();

    // Resolve the attachment, awaiting an in-flight upload if needed.
    let url = photoUrl;
    if (file && !url) {
      const pending = uploadRef.current;
      if (pending && pending.file === file) url = await pending.promise;
    }
    if (file && !url) {
      setUploadState("error");
      return;
    }
    if (!body && !url) return;

    setSending(true);
    setError(null);
    try {
      await trpc.admin.sendMessage.mutate({
        id: orderId,
        body,
        ...(url ? { photoUrl: url, photo: file?.name } : {}),
      });
      setInput("");
      clearPhoto();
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

  async function cancelOrder() {
    if (cancelling) return;
    setCancelling(true);
    setError(null);
    setCancelNotice(null);
    // Only attempt a refund when the order can actually be refunded.
    const refund = refundChecked && !!order?.refundable;
    try {
      const res = await trpc.admin.cancelOrder.mutate({
        id: orderId,
        refund,
      });
      setConfirmingCancel(false);
      // The cancellation succeeded even when the refund didn't — surface the
      // refund outcome distinctly so the studio knows whether to act in Stripe.
      if (res.refundError) {
        setError(res.refundError);
      } else if (res.refunded) {
        setCancelNotice("Order cancelled and the full amount was refunded.");
      } else {
        setCancelNotice("Order cancelled.");
      }
      await refresh();
    } catch (err) {
      setError(
        err instanceof TRPCClientError
          ? err.message
          : "Could not cancel the order."
      );
    } finally {
      setCancelling(false);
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
      await refresh().catch(() => {
        // Confirmation email already succeeded; ignore transient refresh failure.
      });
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
      <AdminWorkbench>
        <AdminTopBar userEmail={userEmail} />
        <Container>
          <BackLink href="/orders">← Back to orders</BackLink>
          <PageTitle>Order not found</PageTitle>
        </Container>
      </AdminWorkbench>
    );
  }

  if (loading || !order) {
    return (
      <AdminWorkbench>
        <AdminTopBar userEmail={userEmail} />
        <Container>
          <Subtle role="status">Loading…</Subtle>
        </Container>
      </AdminWorkbench>
    );
  }

  const total = formatMoney(order.amountTotal, order.currency);
  const nextStates = allowedTransitions(status);
  // Cancellation is a deliberate, separate flow (it can issue a refund), so it's
  // pulled out of the plain forward-transition buttons.
  const forwardStates = nextStates.filter((s) => s !== "cancelled");
  const canCancel = nextStates.includes("cancelled");
  const ship = order.shipping?.address;

  return (
    <AdminWorkbench>
      <AdminTopBar userEmail={userEmail} />
      <Container>
        <BackLink href="/orders">← Back to orders</BackLink>
        <Header>
          <div>
            <PageTitle>
              Order <AccessionCode>{order.orderNumber}</AccessionCode>
            </PageTitle>
            <Subtle>
              Placed {formatDate(order.createdAt)}
              {order.email ? ` · ${order.email}` : ""}
            </Subtle>
          </div>
          <OrderStatusBadge status={order.status} />
        </Header>

        <FulfillmentRail status={order.status} variant="expanded" />

        {error && <ErrorText role="alert">{error}</ErrorText>}

        <Grid>
          <Card>
            <SectionTitle>Summary</SectionTitle>
            <Items>
              {order.items.map((item, i) => {
                const photoUrl = safeBlobPhotoUrl(item.photoUrl);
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
            <Meta>
              <dt>Design</dt>
              <dd>
                {order.designMode === "skip"
                  ? "Customer skipped design confirmation (no preview sent)"
                  : "Customer requested a design preview"}
              </dd>
            </Meta>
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
            {status === "confirmed" && order.designMode === "skip" && (
              <Subtle style={{ marginBottom: 12 }}>
                The customer skipped design confirmation, so this order started
                as confirmed. Review the design and move it to In production
                when the studio has approved it.
              </Subtle>
            )}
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
                {status === "cancelled"
                  ? order.refundedAt
                    ? " — refunded."
                    : " — no refund issued."
                  : " — no further changes."}
              </Subtle>
            ) : (
              <>
                {forwardStates.length > 0 && (
                  <Actions>
                    {forwardStates.map((s) => (
                      <Button
                        key={s}
                        type="button"
                        variant="primary"
                        disabled={savingStatus || cancelling}
                        onClick={() => changeStatus(s)}
                      >
                        Mark {ORDER_STATUS_LABELS[s]}
                      </Button>
                    ))}
                  </Actions>
                )}

                {canCancel &&
                  (confirmingCancel ? (
                    <CancelPanel>
                      <p>
                        Cancel this order? This closes the order and the
                        conversation and can&apos;t be undone.
                      </p>
                      {order.refundable ? (
                        <label>
                          <input
                            type="checkbox"
                            checked={refundChecked}
                            disabled={cancelling}
                            onChange={(e) =>
                              setRefundChecked(e.target.checked)
                            }
                          />
                          <span>
                            Refund the full amount{total ? ` (${total})` : ""} to
                            the customer.
                          </span>
                        </label>
                      ) : (
                        <p>
                          No payment is on file for this order, so no refund can
                          be issued.
                        </p>
                      )}
                      <Actions>
                        <Button
                          type="button"
                          variant="danger"
                          disabled={cancelling}
                          onClick={cancelOrder}
                        >
                          {cancelling ? "Cancelling…" : "Cancel order"}
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          disabled={cancelling}
                          onClick={() => setConfirmingCancel(false)}
                        >
                          Keep order
                        </Button>
                      </Actions>
                    </CancelPanel>
                  ) : (
                    <Actions>
                      <Button
                        type="button"
                        variant="danger"
                        disabled={savingStatus || cancelling}
                        onClick={() => {
                          setRefundChecked(!!order.refundable);
                          setConfirmingCancel(true);
                        }}
                      >
                        Cancel order
                      </Button>
                    </Actions>
                  ))}
              </>
            )}

            {cancelNotice && (
              <Subtle role="status" style={{ color: token.ink }}>
                {cancelNotice}
              </Subtle>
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
                    type="button"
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
                    {m.body && <p>{m.body}</p>}
                    {m.photoUrl && (
                      <BubbleImage
                        href={m.photoUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        title="View full size"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={m.photoUrl} alt={m.photo ?? "Shared photo"} />
                      </BubbleImage>
                    )}
                  </Bubble>
                ))
              )}
            </Log>
            {open ? (
              <Composer>
                {file && previewUrl && (
                  <Pending>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={previewUrl} alt={`Preview of ${file.name}`} />
                    <div className="meta">
                      <strong>{file.name}</strong>
                      {uploadState === "uploading" && <span>Uploading…</span>}
                      {uploadState === "done" && (
                        <span data-state="done">✓ Ready to send</span>
                      )}
                      {uploadState === "error" && (
                        <span data-state="error">Upload failed — try again</span>
                      )}
                    </div>
                    <button type="button" onClick={clearPhoto}>
                      Remove
                    </button>
                  </Pending>
                )}
                <InputRow onSubmit={handleSend}>
                  <AttachInput
                    id="admin-conversation-photo"
                    type="file"
                    accept="image/*"
                    onChange={handleFileChange}
                    disabled={sending}
                  />
                  <Attach
                    htmlFor="admin-conversation-photo"
                    aria-disabled={sending}
                    title="Attach a photo"
                    aria-label="Attach a photo"
                  >
                    <PaperclipIcon />
                  </Attach>
                  <input
                    type="text"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    placeholder="Reply to the customer…"
                    aria-label="Reply"
                    disabled={sending}
                  />
                  <Button
                    type="submit"
                    disabled={
                      sending ||
                      uploadState === "uploading" ||
                      (!input.trim() && !file)
                    }
                  >
                    Send
                  </Button>
                </InputRow>
              </Composer>
            ) : (
              <Subtle>
                Conversation closed — this order is {orderStatusWord(status)}.
              </Subtle>
            )}
          </Card>
        </Grid>

        <AuditCard>
          <AuditHeader>
            <SectionTitle style={{ margin: 0 }}>
              Activity &amp; Audit Trail
            </SectionTitle>
            <AuditMeta>
              <span>
                {auditLogs.length}{" "}
                {auditLogs.length === 1 ? "event" : "events"}
              </span>
              <AppendOnlyTag>Append-only</AppendOnlyTag>
            </AuditMeta>
          </AuditHeader>
          <AuditTrailList
            entries={auditLogs}
            emptyMessage="No admin actions recorded for this order yet."
          />
        </AuditCard>
      </Container>
    </AdminWorkbench>
  );
}

function orderStatusWord(status: string) {
  return status === "cancelled" ? "cancelled" : "complete";
}
