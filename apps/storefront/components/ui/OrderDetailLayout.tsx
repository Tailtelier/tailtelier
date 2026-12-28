"use client";

import styled from "@emotion/styled";
import { mobile, visuallyHidden } from "@/components/ui/styles";

/**
 * Layout primitives for the order detail page (app/orders/[id]/page.tsx).
 * Extracted from the former `.order-*` rules in globals.css into reusable
 * Emotion styled components, per the project convention that component-scoped
 * styling lives in `styled` components rather than global CSS.
 *
 * Design tokens are inlined so these components are self-contained and do not
 * depend on the `:root` custom properties declared in globals.css — matching
 * the approach used by the sibling order pages. The font stacks reference the
 * next/font CSS variables set on the <html> element by app/layout.tsx.
 */
const token = {
  bg: "#211510",
  ink: "#f6efe4",
  inkSoft: "#c9b9a6",
  line: "rgba(230, 217, 195, 0.16)",
  card: "#2c1c15",
  shadowSm: "0 14px 36px -20px rgba(10, 5, 2, 0.78)",
  radius: "10px",
  serif: "var(--font-display), Georgia, serif",
  gold: "#ce9e56",
  goldDeep: "#ce9e56",
};

const tablet = "@media (max-width: 900px)";

// Page container — narrower than the global `.container` to keep the order
// summary and conversation comfortably readable.
export const OrderPage = styled.div`
  width: 100%;
  max-width: 980px;
  margin: 0 auto;
  padding: 0 24px;
`;

export const OrderHeader = styled.header`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
  flex-wrap: wrap;
  margin: 12px 0 32px;

  ${mobile} {
    gap: 14px;
    margin: 4px 0 20px;
  }
`;

// Slot for the progress stepper beside the page title. It takes the remaining
// width (wrapping under the title on tablets) and is hidden on phones, where
// the compact stepper inside the Summary card (OrderSummaryProgress) takes over.
export const OrderHeaderProgress = styled.div`
  flex: 1 1 420px;
  max-width: 600px;
  display: flex;
  justify-content: flex-end;

  ${mobile} {
    display: none;
  }
`;

// Phone-only slot at the foot of the Summary card holding the compact stepper
// and its "current step" caption — the counterpart of OrderHeaderProgress.
export const OrderSummaryProgress = styled.div`
  display: none;

  ${mobile} {
    display: flex;
    flex-direction: column;
    gap: 10px;
    margin-top: 14px;
    padding-top: 14px;
    border-top: 1px solid ${token.line};
  }
`;

// "Design & Chat · Step 2 of 6" under the compact stepper.
export const OrderProgressCaption = styled.p`
  font-size: 0.85rem;
  font-variant-numeric: tabular-nums;
  color: ${token.ink};

  strong {
    font-weight: 600;
  }

  span {
    color: ${token.inkSoft};
  }
`;

export const OrderMeta = styled.p`
  color: ${token.inkSoft};
  font-size: 0.92rem;
  font-variant-numeric: tabular-nums;
  margin-top: 6px;
  margin-bottom: 12px;

  strong {
    color: ${token.ink};
    font-weight: 600;
  }
`;

export const OrderGrid = styled.div`
  display: grid;
  grid-template-columns: 0.75fr 1.25fr;
  gap: 32px;
  align-items: start;

  ${tablet} {
    grid-template-columns: 1fr;
    gap: 40px;
  }

  ${mobile} {
    gap: 20px;
  }

  /* Grid items default to min-width: auto and won't shrink below their
     content's intrinsic width — the conversation column's composer row would
     otherwise force the whole page wider than a phone viewport. */
  & > * {
    min-width: 0;
  }
`;

export const OrderSummary = styled.div`
  background: ${token.card};
  border: 1px solid ${token.line};
  border-radius: ${token.radius};
  padding: 24px;
  box-shadow: ${token.shadowSm};

  ${mobile} {
    padding: 16px;
  }
`;

// Shared section heading for the summary and conversation panels.
export const OrderSectionTitle = styled.h2`
  font-size: 1.3rem;
  margin-bottom: 14px;

  /* On phones the compact Summary card speaks for itself: keep the heading
     for screen readers only. */
  ${mobile} {
    ${visuallyHidden}
  }
`;

export const OrderItems = styled.ul`
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 14px;

  /* On phones a single item is already shown in the fold row above. */
  ${mobile} {
    &[data-single="true"] {
      display: none;
    }
  }
`;

// An order line: the uploaded photo thumbnail (when present) beside a text
// column of name, options and price.
export const OrderItemMain = styled.div`
  display: flex;
  align-items: center;
  gap: 14px;
  min-width: 0;
`;

// Name / options / price stacked in one column at matched sizes, so a long
// name can wrap without a price beside it competing for the line.
export const OrderItemText = styled.span`
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
  line-height: 1.35;

  strong {
    font-size: 0.95rem;
    font-weight: 600;
  }

  span {
    font-size: 0.85rem;
    color: ${token.inkSoft};
  }

  ${mobile} {
    strong {
      font-size: 0.88rem;
    }

    span {
      font-size: 0.8rem;
    }
  }
`;

export const OrderItemPrice = styled.span`
  && {
    margin-top: 4px;
    font-size: 0.9rem;
    font-variant-numeric: tabular-nums;
    color: ${token.ink};
    white-space: nowrap;
  }

  ${mobile} {
    && {
      font-size: 0.82rem;
    }
  }
`;

// Thumbnail of the customer's uploaded photo, sized large enough to actually
// recognise the pet, and linking to the full image so it can be opened or
// downloaded.
export const OrderItemThumb = styled.a`
  display: block;
  flex-shrink: 0;
  width: 72px;
  height: 72px;
  border-radius: 10px;
  overflow: hidden;
  border: 1px solid ${token.line};
  transition: opacity 0.15s, border-color 0.15s;

  ${mobile} {
    width: 56px;
    height: 56px;
  }

  &:hover {
    opacity: 0.9;
    border-color: ${token.ink};
  }

  &:focus-visible {
    outline: 2px solid ${token.gold};
    outline-offset: 2px;
  }

  img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
  }
`;

export const OrderTotal = styled.p`
  display: flex;
  justify-content: space-between;
  margin-top: 18px;
  padding-top: 16px;
  border-top: 1px solid ${token.line};
  font-family: ${token.serif};
  font-size: 1.1rem;
  font-variant-numeric: tabular-nums;

  /* On phones the total lives in the fold row, so it isn't shown twice. */
  ${mobile} {
    display: none;
  }
`;

export const OrderShip = styled.p`
  color: ${token.inkSoft};
  font-size: 0.9rem;
  margin-top: 12px;

  ${mobile} {
    font-size: 0.85rem;
    margin-top: 0;
  }
`;

// --- Phone fold -----------------------------------------------------------
// On phones the Summary card collapses into one row (photo, item, total and a
// "Details" toggle); the rest of the summary opens below it. On wider screens
// the row is hidden and the details are always shown.

export const OrderFoldRow = styled.button`
  display: none;

  ${mobile} {
    display: flex;
    align-items: center;
    gap: 12px;
    width: 100%;
    padding: 0;
    border: none;
    background: none;
    font: inherit;
    color: inherit;
    text-align: left;
    cursor: pointer;

    &:is(div) {
      cursor: default;
    }

    &:focus-visible {
      outline: 2px solid ${token.gold};
      outline-offset: 4px;
      border-radius: 10px;
    }
  }
`;

export const OrderFoldThumb = styled.span`
  flex-shrink: 0;
  width: 52px;
  height: 52px;
  border-radius: 10px;
  overflow: hidden;
  border: 1px solid ${token.line};
  background: ${token.bg};

  img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
  }
`;

export const OrderFoldText = styled.span`
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;

  strong {
    font-size: 0.92rem;
    font-weight: 600;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  span {
    font-size: 0.8rem;
    color: ${token.inkSoft};
  }
`;

// The total in the fold row's second line; kept whole so "129.00 USD" never
// splits across lines.
export const OrderFoldPrice = styled.span`
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
`;

export const OrderFoldAction = styled.span`
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 0.8rem;
  font-weight: 600;
  color: ${token.goldDeep};

  svg {
    transition: transform 0.2s ease;
  }

  &[data-open="true"] svg {
    transform: rotate(180deg);
  }

  @media (prefers-reduced-motion: reduce) {
    svg {
      transition: none;
    }
  }
`;

export const OrderFoldBody = styled.div`
  ${mobile} {
    display: flex;
    flex-direction: column;
    gap: 10px;
    margin-top: 14px;
    padding-top: 14px;
    border-top: 1px solid ${token.line};

    &[data-open="false"] {
      display: none;
    }
  }
`;

// "View your photo" link — phones only, for single-item orders whose item
// line (with its thumbnail link) is folded into the row above.
export const OrderFoldPhotoLink = styled.a`
  display: none;

  ${mobile} {
    display: inline;
    font-size: 0.85rem;
    color: ${token.goldDeep};
    text-decoration: underline;
    text-underline-offset: 3px;
  }
`;
