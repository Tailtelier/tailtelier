"use client";

import styled from "@emotion/styled";

/**
 * The muted "Total charged · Receipt sent to …" line on the checkout success
 * page — formerly the `.success-detail` global class.
 *
 * The ink-soft token is inlined so the component is self-contained and does not
 * depend on the `:root` custom properties declared in globals.css.
 */
export const SuccessDetail = styled.p`
  color: #6b6256;
  font-size: 0.95rem;
`;
