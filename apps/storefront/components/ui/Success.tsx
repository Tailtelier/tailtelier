"use client";

import styled from "@emotion/styled";

/*
 * Typography for the "Order confirmed" page shown after a successful checkout.
 */

/**
 * The short description under "Thank you ✦": centered, in three stacked
 * lines. The opening text is the first line; the `<line>` rich-text chunk
 * (rendered as a `span`) and the bolded `<strong>` chunk each start a new line
 * below it.
 *
 * Color and size come from the `p` rule in `CartEmpty`, which this sits inside.
 */
export const SuccessLead = styled.p`
  text-align: center;
  text-wrap: balance;

  span,
  strong {
    display: block;
  }
`;

/**
 * The muted "Total charged · Receipt sent to …" line below the stepper —
 * formerly the `.success-detail` global class.
 *
 * The ink-soft token is inlined so the component is self-contained and does not
 * depend on the `:root` custom properties declared in globals.css.
 */
export const SuccessDetail = styled.p`
  && {
    color: #c9b9a6;
    font-size: 0.95rem;
    font-variant-numeric: tabular-nums;
  }
`;
