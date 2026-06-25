"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import {
  Chat,
  ChatAuthor,
  ChatBubble,
  ChatClosed,
  ChatConfirm,
  ChatEmpty,
  ChatError,
  ChatInput,
  ChatLog,
} from "@/components/ui/Chat";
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
    <Chat>
      <ChatLog role="log" aria-live="polite" ref={logRef}>
        {messages.length === 0 ? (
          <ChatEmpty>
            No messages yet. Share any engraving notes or questions below — our
            studio will reply here.
          </ChatEmpty>
        ) : (
          messages.map((m) => (
            <ChatBubble key={m.id} sender={m.sender}>
              <ChatAuthor>
                {m.sender === "studio" ? "Tailtelier studio" : "You"}
              </ChatAuthor>
              <p>{m.body}</p>
            </ChatBubble>
          ))
        )}
      </ChatLog>

      {error && <ChatError>{error}</ChatError>}

      {canMessage ? (
        <>
          <ChatInput onSubmit={handleSend}>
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
          </ChatInput>
          {canConfirm && (
            <ChatConfirm>
              <p>Happy with the details? Confirm to start crafting.</p>
              <Button
                type="button"
                variant="primary"
                onClick={confirm}
                disabled={confirming}
              >
                {confirming ? "Confirming…" : "Confirm order"}
              </Button>
            </ChatConfirm>
          )}
        </>
      ) : (
        <ChatClosed>
          Conversation closed — this order is complete. Thank you for choosing
          our studio.
        </ChatClosed>
      )}
    </Chat>
  );
}
