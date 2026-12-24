"use client";

import { useCallback, useEffect, useState } from "react";
import { TRPCClientError } from "@trpc/client";
import { canMessage as statusCanMessage } from "@tailtelier/shared/orders/status";
import { trpc } from "./client";

export type ConversationMessage = {
  id: string;
  sender: "customer" | "studio";
  body: string;
  /** Public Blob URL of an attached photo, when the message carries one. */
  photoUrl?: string;
  /** Original file name of the attached photo, for alt text / download. */
  photo?: string;
};

/** An optional photo attachment for an outgoing message. */
export type OutgoingPhoto = { url: string; name?: string };

const POLL_INTERVAL_MS = 3000;

type UseOrderConversation = {
  messages: ConversationMessage[];
  status: string;
  /** True while the conversation is open (order not delivered/cancelled) —
   *  messages can be sent and the live poll runs. */
  canMessage: boolean;
  /** True while the order is pending and the customer chose design preview —
   *  the customer can still confirm it. Always false for orders that skipped
   *  customer design confirmation (the studio confirms those). */
  canConfirm: boolean;
  sending: boolean;
  confirming: boolean;
  /** User-facing error from the last send/confirm attempt, or null. */
  error: string | null;
  /** Send a customer message with optional photo attachment. Returns true if it
   *  was sent (so the caller can clear its input); false when there's nothing to
   *  send (empty text and no photo) or on error. */
  sendMessage: (body: string, photo?: OutgoingPhoto) => Promise<boolean>;
  /** Confirm the order, closing the conversation. */
  confirm: () => Promise<void>;
};

// Wraps the order-conversation tRPC calls (orders.messages / orders.sendMessage
// / orders.confirm) together with the state they share: messages, status, and
// the live poll. They're bundled in one hook because they're coupled — sending
// triggers a refresh, confirming updates the status that gates the poll — so
// splitting them into independent hooks would just push that orchestration back
// into the component.
export function useOrderConversation({
  orderId,
  initialStatus,
  initialMessages,
  customerConfirms = true,
}: {
  orderId: string;
  initialStatus: string;
  initialMessages: ConversationMessage[];
  /** Whether this order asks the customer to confirm the design (design
   *  preview mode). Defaults to true, the original flow. */
  customerConfirms?: boolean;
}): UseOrderConversation {
  const [messages, setMessages] = useState<ConversationMessage[]>(
    initialMessages
  );
  const [status, setStatus] = useState(initialStatus);
  const [sending, setSending] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // The thread is open for messaging until the order reaches a terminal state;
  // confirming is only offered while the order is still pending.
  const canMessage = statusCanMessage(status);
  // Skip-design-confirmation orders never offer the customer confirm step.
  const canConfirm = customerConfirms && status === "pending";

  // Pull the latest status and messages. Errors are swallowed: this runs on a
  // poll, so the next tick simply retries.
  const refresh = useCallback(async () => {
    try {
      const data = await trpc.orders.messages.query({ id: orderId });
      setStatus(data.status);
      setMessages(data.messages);
    } catch {
      // Transient network errors are ignored; the next poll will retry.
    }
  }, [orderId]);

  // Poll for new messages and status changes while the conversation is open, so
  // the customer sees studio replies and status changes as the order moves
  // through production and shipping.
  useEffect(() => {
    if (!canMessage) return;
    const timer = setInterval(refresh, POLL_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [canMessage, refresh]);

  const sendMessage = useCallback(
    async (body: string, photo?: OutgoingPhoto) => {
      const trimmed = body.trim();
      // Nothing to send if there's neither text nor a photo.
      if ((!trimmed && !photo) || sending) return false;
      setSending(true);
      setError(null);
      try {
        await trpc.orders.sendMessage.mutate({
          id: orderId,
          body: trimmed,
          ...(photo ? { photoUrl: photo.url, photo: photo.name } : {}),
        });
        await refresh();
        return true;
      } catch (err) {
        if (err instanceof TRPCClientError) {
          setError(err.message);
          // CONFLICT means the order was just confirmed elsewhere — resync.
          if (err.data?.code === "CONFLICT") await refresh();
        } else {
          setError("Could not send your message.");
        }
        return false;
      } finally {
        setSending(false);
      }
    },
    [orderId, sending, refresh]
  );

  const confirm = useCallback(async () => {
    if (confirming) return;
    setConfirming(true);
    setError(null);
    try {
      // confirm is idempotent — it returns the resulting (or current) status,
      // so there's no separate "already confirmed" case to handle here.
      const result = await trpc.orders.confirm.mutate({ id: orderId });
      setStatus(result.status);
    } catch (err) {
      const message =
        err instanceof TRPCClientError
          ? err.message
          : "Could not confirm your order.";
      setError(message);
    } finally {
      setConfirming(false);
    }
  }, [orderId, confirming]);

  return {
    messages,
    status,
    canMessage,
    canConfirm,
    sending,
    confirming,
    error,
    sendMessage,
    confirm,
  };
}
