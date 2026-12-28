"use client";

import styled from "@emotion/styled";

/**
 * The breadcrumb trail at the top of the shop, product, cart, and order pages —
 * formerly the `.crumbs` global class. Rendered as a <nav>; pass
 * `aria-label="Breadcrumb"` at the call site. Wrap each crumb in a <Link> or a
 * <span>; the trailing `<span>/</span>` separators and the current-page label
 * are styled by the child selectors below.
 *
 * Design tokens are inlined so the component is self-contained and does not
 * depend on the `:root` custom properties declared in globals.css.
 */
const token = {
  ink: "#2b2620",
  inkSoft: "#6b6256",
  goldDeep: "#8a6d3f",
  line: "#e6ddcf",
};

export const Breadcrumb = styled.nav`
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  align-items: center;
  font-size: 0.85rem;
  color: ${token.inkSoft};
  margin-bottom: 28px;

  a {
    transition: color 0.15s ease;
  }

  a:hover {
    color: ${token.goldDeep};
  }

  span[aria-hidden="true"] {
    color: ${token.inkSoft};
    opacity: 0.45;
  }

  span[aria-current="page"] {
    color: ${token.ink};
    font-weight: 500;
  }
`;
