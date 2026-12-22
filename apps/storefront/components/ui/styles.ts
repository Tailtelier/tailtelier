/**
 * Small style snippets shared by styled components, interpolated into their
 * template literals (e.g. `${mobile} { … }` or `${visuallyHidden}`).
 */

/** The storefront's phone breakpoint. */
export const mobile = "@media (max-width: 640px)";

/** Hide an element visually while keeping it available to screen readers. */
export const visuallyHidden = `
  position: absolute;
  width: 1px;
  height: 1px;
  margin: -1px;
  padding: 0;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
`;
