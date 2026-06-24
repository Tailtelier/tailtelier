"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/Button";
import {
  useOrderConversation,
  type ConversationMessage,
} from "@/lib/trpc/use-order-conversation";

export type { ConversationMessage };

export function OrderConversation({
  orderId,
  initialStatus,
  initialMessages,
}: {
  orderId: string;
  initialStatus: string;
  initialMessages: ConversationMessage[];
}) {
  const {
    messages,
    canMessage,
    canConfirm,
    sending,
    confirming,
    error,
    sendMessage,
    confirm,
  } = useOrderConversation({ orderId, initialStatus, initialMessages });
  const [input, setInput] = useState("");
  const logRef = useRef<HTMLDivElement>(null);
  const prevCountRef = useRef(messages.length);

  // Keep the latest message in view when a new one arrives. We scroll the chat
  // log container itself (never `scrollIntoView`, which would scroll the whole
  // page) and only on an actual new message — the 3s poll hands back a fresh
  // array each tick, so reacting to every `messages` change would yank the view
  // down constantly. We also skip the auto-scroll when the user has scrolled up
  // to read history, so an incoming message doesn't interrupt them.
  useEffect(() => {
    const log = logRef.current;
    const isNewMessage = messages.length > prevCountRef.current;
    prevCountRef.current = messages.length;
    if (!log || !isNewMessage) return;
    const nearBottom =
      log.scrollHeight - log.scrollTop - log.clientHeight < 80;
    if (nearBottom) log.scrollTop = log.scrollHeight;
  }, [messages]);

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    // Clear the input only if the message actually went through, so a failed
    // send leaves the text in place for the user to retry.
    if (await sendMessage(input)) setInput("");
  }

  return (
    <div className="chat">
      <div className="chat-log" role="log" aria-live="polite" ref={logRef}>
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
      </div>

      {error && <p className="chat-error">{error}</p>}

      {canMessage ? (
        <>
          <form className="chat-input" onSubmit={handleSend}>
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Write a message…"
              aria-label="Message"
              disabled={sending}
            />
            <Button
              type="submit"
              variant="ghost"
              disabled={sending || !input.trim()}
            >
              Send
            </Button>
          </form>
          {canConfirm && (
            <div className="chat-confirm">
              <p>Happy with the details? Confirm to start crafting.</p>
              <Button
                type="button"
                variant="primary"
                onClick={confirm}
                disabled={confirming}
              >
                {confirming ? "Confirming…" : "Confirm order"}
              </Button>
            </div>
          )}
        </>
      ) : (
        <p className="chat-closed">
          Conversation closed — this order is complete. Thank you for choosing
          our studio.
        </p>
      )}
    </div>
  );
}
