// Single source of truth for an order's lifecycle. The customer-facing badge,
// the conversation hook, and the admin portal all derive their behaviour from
// here so they can never disagree about what a status means or which moves are
// legal.
//
// Status is stored as free text in the database (see lib/db/schema.ts); the
// lifecycle is enforced in application code rather than a DB enum, which keeps
// new states a code-only change with no migration.

export const ORDER_STATUSES = [
  "pending",
  "confirmed",
  "in_production",
  "shipped",
  "delivered",
  "cancelled",
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

// Human-readable labels for each status.
export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  pending: "Pending confirmation",
  confirmed: "Confirmed",
  in_production: "In production",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

// Terminal states: the order is finished (or abandoned) and the conversation is
// closed. No further status changes or messages are accepted.
const TERMINAL: ReadonlySet<OrderStatus> = new Set(["delivered", "cancelled"]);

// The legal next states from each status. The studio drives most transitions;
// the customer can additionally confirm a pending order from their order page.
// Every non-terminal state can also be cancelled.
const TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  pending: ["confirmed", "cancelled"],
  confirmed: ["in_production", "cancelled"],
  in_production: ["shipped", "cancelled"],
  shipped: ["delivered"],
  delivered: [],
  cancelled: [],
};

// The customer-facing progress stepper's stages, in order. "paid" has no
// status of its own: every order that exists has been paid for, so it is
// always complete. Cancelled orders aren't on this path (see orderProgressStep).
export const ORDER_PROGRESS_STEPS = [
  "paid",
  "design",
  "designConfirmed",
  "production",
  "shipping",
  "delivered",
] as const;

export type OrderProgressStep = (typeof ORDER_PROGRESS_STEPS)[number];

const PROGRESS_STEP_BY_STATUS: Partial<Record<OrderStatus, OrderProgressStep>> = {
  pending: "design",
  confirmed: "designConfirmed",
  in_production: "production",
  shipped: "shipping",
  delivered: "delivered",
};

// The stepper stage an order is currently at, or null when the order isn't on
// the normal path (cancelled, or an unrecognised legacy status) — callers then
// show the plain status badge instead.
// Steps that are a finished milestone once reached, rather than a stage still
// in progress: the stepper shows them ticked instead of as the live step.
const MILESTONE_STEPS: ReadonlySet<OrderProgressStep> = new Set(["designConfirmed", "delivered"]);

export function isMilestoneStep(step: OrderProgressStep): boolean {
  return MILESTONE_STEPS.has(step);
}

export function orderProgressStep(status: string): OrderProgressStep | null {
  return isOrderStatus(status) ? (PROGRESS_STEP_BY_STATUS[status] ?? null) : null;
}

export function isOrderStatus(value: string): value is OrderStatus {
  return (ORDER_STATUSES as readonly string[]).includes(value);
}

export function orderStatusLabel(status: string): string {
  return isOrderStatus(status) ? ORDER_STATUS_LABELS[status] : status;
}

// Whether the order has reached a terminal state. Unknown statuses are treated
// as non-terminal so a legacy value never silently locks a conversation.
export function isTerminalStatus(status: string): boolean {
  return isOrderStatus(status) && TERMINAL.has(status);
}

// Whether the customer and studio can still exchange messages. The thread stays
// open through the whole lifecycle and only closes once the order is delivered
// or cancelled.
export function canMessage(status: string): boolean {
  return !isTerminalStatus(status);
}

// The statuses an order may move to from its current one. An unknown current
// status yields no transitions (the admin UI shows it read-only).
export function allowedTransitions(status: string): OrderStatus[] {
  return isOrderStatus(status) ? TRANSITIONS[status] : [];
}

// Whether `next` is a legal transition from `current`.
export function canTransition(current: string, next: string): next is OrderStatus {
  return isOrderStatus(next) && allowedTransitions(current).includes(next);
}
