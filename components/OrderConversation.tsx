"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export type ConversationMessage = {
  id: string;
  sender: "customer" | "studio";
  body: string;
};

const POLL_INTERVAL_MS = 3000;

export function OrderConversation({
  orderId,
  initialStatus,
  initialMessages,
}: {
  orderId: string;
  initialStatus: string;
  initialMessages: ConversationMessage[];
}) {
  const [messages, setMessages] = useState<ConversationMessage[]>(
    initialMessages
  );
  const [status, setStatus] = useState(initialStatus);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement>(null);

  const isOpen = status === "pending";

  // Poll for new messages and status changes while the conversation is open.
  const refresh = useCallback(async () => {
    try {
      const res = await fetch(`/api/orders/${orderId}/messages`, {
        cache: "no-store",
      });
      if (!res.ok) return;
      const data = (await res.json()) as {
        status: string;
        messages: ConversationMessage[];
      };
      setStatus(data.status);
      setMessages(data.messages);
    } catch {
      // Transient network errors are ignored; the next poll will retry.
    }
  }, [orderId]);

  useEffect(() => {
    if (!isOpen) return;
    const timer = setInterval(refresh, POLL_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [isOpen, refresh]);

  // Keep the latest message in view.
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  async function sendMessage(e: React.FormEvent) {
    e.preventDefault();
    const body = input.trim();
    if (!body || sending) return;
    setSending(true);
    setError(null);
    try {
      const res = await fetch(`/api/orders/${orderId}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ body }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error ?? "Could not send your message.");
        // A 409 means the order was just confirmed elsewhere — resync.
        if (res.status === 409) await refresh();
        return;
      }
      setInput("");
      await refresh();
    } catch {
      setError("Could not send your message.");
    } finally {
      setSending(false);
    }
  }

  async function confirm() {
    if (confirming) return;
    setConfirming(true);
    setError(null);
    try {
      const res = await fetch(`/api/orders/${orderId}/confirm`, {
        method: "POST",
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok || res.status === 409) {
        setStatus(data.status ?? "confirmed");
      } else {
        setError(data.error ?? "Could not confirm your order.");
      }
    } catch {
      setError("Could not confirm your order.");
    } finally {
      setConfirming(false);
    }
  }

  return (
    <div className="chat">
      <div className="chat-log" role="log" aria-live="polite">
        {messages.length === 0 ? (
          <p className="chat-empty">
            No messages yet. Share any engraving notes or questions below — our
            studio will reply here.
          </p>
        ) : (
          messages.map((m) => (
            <div key={m.id} className={`chat-bubble chat-bubble-${m.sender}`}>
              <span className="chat-author">
                {m.sender === "studio" ? "Tailtelier studio" : "You"}
              </span>
              <p>{m.body}</p>
            </div>
          ))
        )}
        <div ref={endRef} />
      </div>

      {error && <p className="chat-error">{error}</p>}

      {isOpen ? (
        <>
          <form className="chat-input" onSubmit={sendMessage}>
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Write a message…"
              aria-label="Message"
              disabled={sending}
            />
            <button
              type="submit"
              className="btn btn-ghost"
              disabled={sending || !input.trim()}
            >
              Send
            </button>
          </form>
          <div className="chat-confirm">
            <p>Happy with the details? Confirm to start crafting.</p>
            <button
              type="button"
              className="btn btn-primary"
              onClick={confirm}
              disabled={confirming}
            >
              {confirming ? "Confirming…" : "Confirm order"}
            </button>
          </div>
        </>
      ) : (
        <p className="chat-closed">
          Conversation closed — this order has been confirmed and is now in our
          studio.
        </p>
      )}
    </div>
  );
}
