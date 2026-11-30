"use client";

import styled from "@emotion/styled";

/**
 * The short description under "Thank you ✦" on the checkout success page:
 * centered, with the bolded second sentence (the `<strong>` rich-text chunk)
 * stacked on its own line below the first.
 *
 * Color and size come from the `p` rule in `CartEmpty`, which this sits inside.
 */
export const SuccessLead = styled.p`
  text-align: center;
  text-wrap: balance;

  strong {
    display: block;
  }
`;
