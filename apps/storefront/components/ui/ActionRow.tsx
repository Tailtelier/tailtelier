"use client";

import styled from "@emotion/styled";

/**
 * A centered, wrapping row of actions (buttons or button-styled links).
 * Extracted from the former `.success-actions` rule in globals.css into a
 * reusable Emotion styled component, per the project convention that
 * component-scoped styling lives in `styled` components rather than global CSS.
 *
 * Used on the checkout success page to lay out the "View Order & Chat" / "Back to
 * the shop" buttons, and reusable anywhere a centered button group is wanted.
 */
export const ActionRow = styled.div`
  display: flex;
  gap: 12px;
  justify-content: center;
  align-items: center;
  flex-wrap: wrap;
  /* Optical correction: the heading-to-description gap reads ~4px larger than a
     plain grid gap (the paragraph's line-height adds space above its text), so
     match it here to keep the stepper-to-buttons spacing visually equal. */
  margin-top: 4px;

  /* A <button> (the "View Order & Chat" form) doesn't inherit the body
     line-height the way an <a> does, which left it a few px shorter than its
     sibling link. */
  button {
    line-height: inherit;
  }

  /* Keep the pair side by side on phones: slimmer padding lets both fit the
     327px content width at 375px in every locale. They still wrap on very
     narrow screens rather than overflow. */
  @media (max-width: 640px) {
    gap: 8px;

    a,
    button {
      padding: 12px 16px;
      font-size: 0.9rem;
    }
  }
`;
