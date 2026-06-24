"use client";

import { useEffect, useRef, useState } from "react";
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
    isOpen,
    sending,
    confirming,
    error,
    sendMessage,
    confirm,
  } = useOrderConversation({ orderId, initialStatus, initialMessages });
  const [input, setInput] = useState("");
  const endRef = useRef<HTMLDivElement>(null);

  // Keep the latest message in view.
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    // Clear the input only if the message actually went through, so a failed
    // send leaves the text in place for the user to retry.
    if (await sendMessage(input)) setInput("");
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
          <form className="chat-input" onSubmit={handleSend}>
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
