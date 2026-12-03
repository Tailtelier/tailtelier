"use client";

import styled from "@emotion/styled";

/**
 * The short description under "Thank you ✦" on the checkout success page:
 * centered, in three stacked lines. The opening text is the first line; the
 * `<line>` rich-text chunk (rendered as a `span`) and the bolded `<strong>`
 * chunk each start a new line below it.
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
