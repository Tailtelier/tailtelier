"use client";

import styled from "@emotion/styled";
import { mobile, visuallyHidden } from "@/components/ui/styles";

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
  shadowSm: "0 8px 24px -16px rgba(43, 38, 32, 0.34)",
  radius: "10px",
  sans: "var(--font-sans), system-ui, sans-serif",
  danger: "#a6342b",
  serif: "var(--font-display), Georgia, serif",
  goldDeep: "#8a6d3f",
  customerBg: "#2b2620",
  customerInk: "#fffdf9",
  goldTint: "rgba(176, 141, 87, 0.1)",
  goldTintLine: "rgba(176, 141, 87, 0.34)",
};

// Horizontal padding shared by the panel's header, body and footer bands.
const gutter = "22px";

export type ChatSender = "customer" | "studio";

// Outer panel wrapping the whole conversation: a header band (title + lead),
// the scrollable body, and a footer band (composer + confirm).
export const Chat = styled.div`
  display: flex;
  flex-direction: column;
  background: ${token.card};
  border: 1px solid ${token.line};
  border-radius: ${token.radius};
  box-shadow: ${token.shadowSm};
  overflow: hidden;
`;

// Title and lead copy at the top of the panel, so the heading reads as part of
// the conversation card rather than floating above it.
export const ChatHeader = styled.div`
  padding: 20px ${gutter} 16px;
  border-bottom: 1px solid ${token.line};

  h2 {
    font-family: ${token.serif};
    font-size: 1.35rem;
    font-weight: 400;
    color: ${token.ink};
    margin-bottom: 4px;
  }

  p {
    color: ${token.inkSoft};
    font-size: 0.9rem;
  }

  ${mobile} {
    padding: 18px 18px 14px;
  }
`;

// Holds the reply-time notice and the message log.
export const ChatBody = styled.div`
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 16px ${gutter};

  ${mobile} {
    padding: 14px 18px;
  }
`;

// "Not a live chat" notice: a centered pill on wider screens, plain small text
// on phones (where a wrapped pill looks awkward).
export const ChatNotice = styled.p`
  display: inline-flex;
  align-items: center;
  gap: 8px;
  align-self: center;
  padding: 4px 12px;
  border: 1px solid ${token.line};
  border-radius: 999px;
  background: ${token.bgSoft};
  color: ${token.inkSoft};
  font-size: 0.8rem;
  text-align: center;

  svg {
    flex-shrink: 0;
    color: ${token.goldDeep};
  }

  /* Plain centered text on phones, with the icon inline at the start so a
     wrapped second line stays centered under the first. */
  ${mobile} {
    display: block;
    align-self: stretch;
    padding: 0;
    border: none;
    background: none;

    svg {
      display: inline-block;
      vertical-align: -2px;
      margin-right: 6px;
    }
  }
`;

// Scrollable message list at a fixed height: it never grows with the
// conversation (older messages scroll), and is capped to the viewport so the
// composer stays reachable on short screens.
export const ChatLog = styled.div`
  display: flex;
  flex-direction: column;
  gap: 12px;
  height: min(360px, 55vh);
  flex: none;
  overflow-y: auto;
  overscroll-behavior: contain;
  padding-right: 4px;

  ${mobile} {
    height: min(320px, 50vh);
  }
`;

// Bottom band: error, composer, and the confirm bar.
export const ChatFooter = styled.div`
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 12px ${gutter} 16px;
  border-top: 1px solid ${token.line};
  background: ${token.bgSoft};

  ${mobile} {
    padding: 12px 18px 16px;
  }
`;

export const ChatEmpty = styled.p`
  color: ${token.inkSoft};
  font-size: 0.92rem;
  text-align: center;
  margin: auto 0;
`;

// A single message bubble. `sender` flips alignment and tone: the customer's
// messages sit on the right (warm espresso), the studio's on the left (parchment).
export const ChatBubble = styled("div", {
  shouldForwardProp: (prop) => prop !== "sender",
})<{ sender: ChatSender }>`
  max-width: 78%;
  padding: 10px 14px;
  border-radius: 10px;
  font-size: 0.95rem;
  /* Break long unbroken strings (e.g. a pasted URL) so a message can't push
     its bubble past the chat panel on narrow screens. */
  overflow-wrap: anywhere;

  p {
    margin: 0;
  }

  ${({ sender }) =>
    sender === "customer"
      ? `
        align-self: flex-end;
        background: ${token.customerBg};
        color: ${token.customerInk};
        border-bottom-right-radius: 3px;
      `
      : `
        align-self: flex-start;
        background: ${token.bg};
        color: ${token.ink};
        border: 1px solid ${token.line};
        border-bottom-left-radius: 3px;
      `}
`;

export const ChatAuthor = styled.span`
  display: block;
  font-size: 0.72rem;
  font-weight: 600;
  opacity: 0.7;
  margin-bottom: 3px;
`;

// A photo attached to a message: a thumbnail that links to the full-size image
// (opened in a new tab). Sits below the message text within a bubble, or alone
// when the message is photo-only.
export const ChatImageLink = styled.a`
  display: block;
  margin-top: 6px;
  border-radius: 10px;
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
    border-radius: 10px;
  }
`;

// Vertical wrapper holding the optional pending-attachment preview above the
// composer row.
export const ChatComposer = styled.div`
  display: flex;
  flex-direction: column;
  gap: 10px;
`;

// The hidden file <input>; kept visually hidden (instead of `display: none`)
// so keyboard users can tab to it and open the file picker via ChatAttach.
export const ChatAttachInput = styled.input`
  ${visuallyHidden}
`;

// The "attach a photo" button: a <label htmlFor> tied to the hidden input, so
// the whole control opens the file picker. The `aria-disabled` attribute (set
// by the consumer while a send is in flight) greys it out.
export const ChatAttach = styled.label`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  width: 44px;
  border: 1px solid ${token.line};
  border-radius: 12px;
  background: ${token.bgSoft};
  color: ${token.inkSoft};
  cursor: pointer;
  font-size: 1.15rem;
  line-height: 1;
  transition: border-color 0.15s ease, color 0.15s ease;

  &:hover {
    border-color: ${token.gold};
    color: ${token.ink};
  }

  input[type="file"]:focus-visible + & {
    outline: 2px solid ${token.gold};
    outline-offset: 2px;
    border-color: ${token.gold};
    color: ${token.ink};
  }

  &[aria-disabled="true"] {
    opacity: 0.5;
    pointer-events: none;
  }
`;

// Preview chip for a photo the user has chosen but not yet sent: a thumbnail
// alongside its name, upload status, and a remove action.
export const ChatPending = styled.div`
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 10px;
  border: 1px solid ${token.line};
  border-radius: 12px;
  background: ${token.bg};

  img {
    width: 44px;
    height: 44px;
    flex-shrink: 0;
    object-fit: cover;
    border-radius: 8px;
    border: 1px solid ${token.line};
  }
`;

// Name + status column inside the pending chip.
export const ChatPendingMeta = styled.div`
  display: flex;
  flex-direction: column;
  min-width: 0;
  flex: 1;
  font-size: 0.78rem;
  color: ${token.inkSoft};

  strong {
    font-weight: 500;
    color: ${token.ink};
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  span[data-state="done"] {
    color: ${token.goldDeep};
    font-weight: 500;
  }

  span[data-state="error"] {
    color: ${token.danger};
  }
`;

// The "remove" link that clears the pending photo.
export const ChatPendingRemove = styled.button`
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

  &:hover {
    color: ${token.danger};
  }

  &:focus-visible {
    outline: 2px solid ${token.gold};
    outline-offset: 2px;
    border-radius: 3px;
  }
`;

// Message composer row (text field + send button).
export const ChatInput = styled.form`
  position: relative;
  display: flex;
  gap: 10px;

  input[type="text"] {
    flex: 1;
    /* A flex item's default min-width: auto keeps the text field from
       shrinking below its intrinsic width, overflowing narrow viewports. */
    min-width: 0;
    padding: 12px 14px;
    border: 1px solid ${token.line};
    border-radius: 12px;
    font-family: ${token.sans};
    font-size: 0.95rem;
    background: ${token.card};
    color: ${token.ink};
    transition: border-color 0.15s ease, box-shadow 0.15s ease;
  }

  input[type="text"]:hover:not(:disabled) {
    border-color: ${token.gold};
  }

  input[type="text"]:focus {
    outline: none;
    border-color: ${token.gold};
    box-shadow: 0 0 0 3px rgba(176, 141, 87, 0.24);
  }
`;

// Compact "Confirm design" bar below the composer: prompt and button on one
// row, stacked on phones.
export const ChatConfirm = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 10px 10px 10px 14px;
  background: ${token.goldTint};
  border: 1px solid ${token.goldTintLine};
  border-radius: 12px;

  p {
    color: ${token.goldDeep};
    font-size: 0.85rem;
    font-weight: 500;
  }

  button {
    flex-shrink: 0;
    padding: 10px 20px;
    font-size: 0.88rem;
  }

  ${mobile} {
    flex-direction: column;
    align-items: stretch;
    text-align: center;
    padding: 12px;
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
