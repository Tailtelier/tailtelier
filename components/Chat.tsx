"use client";

import styled from "@emotion/styled";

/**
 * Conversation/chat UI primitives, extracted from the former `.chat-*` rules in
 * globals.css into reusable Emotion styled components, per the project
 * convention that component-scoped styling lives in `styled` components rather
 * than global CSS. Consumed by components/OrderConversation.tsx.
 *
 * Design tokens are inlined so these components are self-contained and do not
 * depend on the `:root` custom properties declared in globals.css — matching
 * the sibling order-page components (OrderDetailLayout, Cart). The font stacks
 * reference the next/font CSS variables set on <html> by app/layout.tsx.
 */
const token = {
  bg: "#f7f3ec",
  bgSoft: "#fffdf9",
  ink: "#2b2620",
  inkSoft: "#6b6256",
  line: "#e6ddcf",
  gold: "#b08d57",
  card: "#ffffff",
  shadowSm: "0 8px 24px -16px rgba(43, 38, 32, 0.4)",
  radius: "18px",
  sans: "var(--font-inter), system-ui, sans-serif",
  danger: "#b3392f",
};

export type ChatSender = "customer" | "studio";

// Outer panel wrapping the whole conversation.
export const Chat = styled.div`
  display: flex;
  flex-direction: column;
  gap: 14px;
  background: ${token.card};
  border: 1px solid ${token.line};
  border-radius: ${token.radius};
  padding: 18px;
  box-shadow: ${token.shadowSm};
`;

// Scrollable message list.
export const ChatLog = styled.div`
  display: flex;
  flex-direction: column;
  gap: 12px;
  max-height: 380px;
  min-height: 160px;
  overflow-y: auto;
  padding-right: 4px;
`;

export const ChatEmpty = styled.p`
  color: ${token.inkSoft};
  font-size: 0.92rem;
  text-align: center;
  margin: auto 0;
`;

// A single message bubble. `sender` flips alignment and color: the customer's
// messages sit on the right (dark), the studio's on the left (light).
export const ChatBubble = styled("div", {
  shouldForwardProp: (prop) => prop !== "sender",
})<{ sender: ChatSender }>`
  max-width: 78%;
  padding: 10px 14px;
  border-radius: 16px;
  font-size: 0.95rem;

  p {
    margin: 0;
  }

  ${({ sender }) =>
    sender === "customer"
      ? `
        align-self: flex-end;
        background: ${token.ink};
        color: ${token.bgSoft};
        border-bottom-right-radius: 4px;
      `
      : `
        align-self: flex-start;
        background: ${token.bg};
        border: 1px solid ${token.line};
        border-bottom-left-radius: 4px;
      `}
`;

export const ChatAuthor = styled.span`
  display: block;
  font-size: 0.72rem;
  font-weight: 600;
  opacity: 0.7;
  margin-bottom: 3px;
`;

// Message composer row (text field + send button).
export const ChatInput = styled.form`
  display: flex;
  gap: 10px;

  input {
    flex: 1;
    padding: 12px 14px;
    border: 1px solid ${token.line};
    border-radius: 12px;
    font-family: ${token.sans};
    font-size: 0.95rem;
    background: ${token.bgSoft};
    color: ${token.ink};
  }

  input:focus {
    outline: none;
    border-color: ${token.gold};
  }
`;

// "Confirm order" prompt shown above the composer.
export const ChatConfirm = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  flex-wrap: wrap;
  padding-top: 14px;
  border-top: 1px solid ${token.line};

  p {
    color: ${token.inkSoft};
    font-size: 0.9rem;
  }
`;

export const ChatClosed = styled.p`
  color: ${token.inkSoft};
  font-size: 0.92rem;
  text-align: center;
  padding: 8px 0;
`;

export const ChatError = styled.p`
  color: ${token.danger};
  font-size: 0.88rem;
`;
