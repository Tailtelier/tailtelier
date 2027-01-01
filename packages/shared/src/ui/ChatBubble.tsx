"use client";

import styled from "@emotion/styled";

const token = {
  bg: "#f7f3ec",
  bgSoft: "#fffdf9",
  ink: "#2b2620",
  line: "#e6ddcf",
};

const mobile = "@media (max-width: 640px)";

// Bubble width on phones. Exported so the admin's phone preview can use it on a
// desktop screen, where the media query below doesn't apply.
export const CHAT_BUBBLE_MOBILE_MAX_WIDTH = "94%";

export type ChatSender = "customer" | "studio";

// A single message bubble. `sender` flips alignment and color: the customer's
// messages sit on the right (dark), the studio's on the left (light).
export const ChatBubble = styled("div", {
  shouldForwardProp: (prop) => prop !== "sender",
})<{ sender: ChatSender }>`
  max-width: 78%;
  padding: 10px 14px;
  border-radius: 16px;
  font-size: 0.95rem;
  line-height: 1.45;
  /* Break long unbroken strings (e.g. a pasted URL) so a message can't push
     its bubble past the chat panel on narrow screens. */
  overflow-wrap: anywhere;

  ${mobile} {
    max-width: ${CHAT_BUBBLE_MOBILE_MAX_WIDTH};
  }

  /* Show line breaks as typed. */
  p {
    margin: 0;
    white-space: pre-wrap;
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
