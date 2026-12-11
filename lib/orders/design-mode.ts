// How the customer wants the design handled before their order is crafted.
// This is an order-level choice (never per line item), made in the cart / on
// the product page and carried through Stripe Checkout into the persisted
// order.
//
//  - "preview": the customer receives a design preview, can discuss and request
//    changes in the order conversation, and confirms the design themselves.
//  - "skip":    no design preview, no pre-production discussion/revision round,
//    and no customer approval step — so the order is recorded straight away as
//    "confirmed" instead of "pending".
//
// Either way the studio's own (internal) review is unchanged: an order only
// reaches production when staff move it there from the admin portal.

export const DESIGN_MODES = ["preview", "skip"] as const;

export type DesignMode = (typeof DESIGN_MODES)[number];

// The default for new carts — and the value assumed for any order recorded
// before this option existed (those orders all went through design preview).
export const DEFAULT_DESIGN_MODE: DesignMode = "preview";

export function isDesignMode(value: unknown): value is DesignMode {
  return (
    typeof value === "string" &&
    (DESIGN_MODES as readonly string[]).includes(value)
  );
}

// Coerce an untrusted/legacy value (localStorage, Stripe metadata, a DB row
// written before the column existed) to a known mode, falling back to preview.
export function toDesignMode(value: unknown): DesignMode {
  return isDesignMode(value) ? value : DEFAULT_DESIGN_MODE;
}

// Whether the customer is the one who confirms the design on a pending order.
// False for skip orders: the studio confirms those internally instead.
export function customerConfirmsDesign(value: unknown): boolean {
  return toDesignMode(value) === "preview";
}

// The Checkout Session metadata key the choice travels under, so the webhook
// can persist it on the order.
export const DESIGN_MODE_METADATA_KEY = "design_mode";

export function readDesignModeMetadata(
  metadata: Record<string, string> | null | undefined
): DesignMode {
  return toDesignMode(metadata?.[DESIGN_MODE_METADATA_KEY]);
}

// Checkout also lists the design option as a $0 line in Stripe's order summary,
// so it's visible beside the products. That line isn't a product: its index is
// stored under this key so the webhook can leave it out of the persisted order.
export const DESIGN_LINE_METADATA_KEY = "design_line_index";

export function readDesignLineIndex(
  metadata: Record<string, string> | null | undefined
): number | null {
  const raw = metadata?.[DESIGN_LINE_METADATA_KEY];
  if (raw == null || !/^\d+$/.test(raw)) return null;
  return Number(raw);
}
