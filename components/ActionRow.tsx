"use client";

import styled from "@emotion/styled";

/**
 * A centered, wrapping row of actions (buttons or button-styled links).
 * Extracted from the former `.success-actions` rule in globals.css into a
 * reusable Emotion styled component, per the project convention that
 * component-scoped styling lives in `styled` components rather than global CSS.
 *
 * Used on the checkout success page to lay out the "View your order" / "Back to
 * the shop" buttons, and reusable anywhere a centered button group is wanted.
 */
export const ActionRow = styled.div`
  display: flex;
  gap: 12px;
  justify-content: center;
  flex-wrap: wrap;
`;
