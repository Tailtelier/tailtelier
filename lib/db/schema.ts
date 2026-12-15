import {
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import type { DesignMode } from "@/lib/orders/design-mode";

// A snapshot of a single line in an order. Orders are immutable records of
// what was bought at the time of purchase, so we store the resolved details
// rather than foreign keys into mutable product data.
export type OrderItem = {
  name: string;
  metal?: string;
  quantity: number;
  // Unit amount in the order currency's smallest unit (e.g. cents).
  unitAmount: number;
  // The customer's uploaded reference photo: original file name and its public
  // URL in Blob storage. Present only when photo storage was configured at
  // checkout. (Stored in the `items` JSONB column — no column migration.)
  photo?: string;
  photoUrl?: string;
};

// Shipping details as captured by Stripe Checkout.
export type ShippingDetails = {
  name?: string | null;
  address?: {
    line1?: string | null;
    line2?: string | null;
    city?: string | null;
    state?: string | null;
    postalCode?: string | null;
    country?: string | null;
  } | null;
};

export const orders = pgTable("orders", {
  id: uuid("id").primaryKey().defaultRandom(),
  // A short, human-friendly order reference (e.g. "TT-7K3P9QM"), generated
  // at insert time by lib/orders/order-number.ts. Unlike the UUID id it's easy
  // to read off an email or type into the order-lookup form, and it carries
  // enough entropy to serve as the customer's (login-less) access key. Unique so
  // a lookup resolves to a single order.
  orderNumber: text("order_number").notNull().unique(),
  // The Stripe Checkout Session id. Unique so webhook retries are idempotent.
  stripeSessionId: text("stripe_session_id").notNull().unique(),
  stripePaymentIntentId: text("stripe_payment_intent_id"),
  email: text("email"),
  status: text("status").notNull().default("paid"),
  // Total in the smallest currency unit (e.g. cents), as Stripe reports it.
  amountTotal: integer("amount_total"),
  currency: text("currency"),
  items: jsonb("items").$type<OrderItem[]>().notNull().default([]),
  shipping: jsonb("shipping").$type<ShippingDetails>(),
  // The customer's order-level design-confirmation choice (see
  // lib/orders/design-mode.ts): "preview" — they receive a design preview and
  // confirm it themselves — or "skip" — no preview and no customer approval
  // step. Defaults to "preview" so orders recorded before this column existed
  // keep their original flow. Studio approval is required in both modes.
  designMode: text("design_mode")
    .$type<DesignMode>()
    .notNull()
    .default("preview"),
  // Carrier tracking link, set by the studio when the order ships. Optional — an
  // order can ship without one, and it can be added or edited afterward.
  trackingUrl: text("tracking_url"),
  // Refund bookkeeping, set when the studio cancels an order and issues a full
  // Stripe refund. `stripeRefundId` is the Stripe refund object's id and
  // `refundedAt` records when we recorded it — both null until a refund is
  // issued. Kept on the order so a refund is auditable and a double-refund can
  // be skipped (see lib/trpc/routers/admin.ts cancelOrder).
  stripeRefundId: text("stripe_refund_id"),
  refundedAt: timestamp("refunded_at", { withTimezone: true }),
  // When the automatic chat greeting (see lib/orders/greeting.ts) was claimed
  // for this order's conversation. Set atomically the first time the customer
  // opens the order page, so the greeting is posted at most once per order —
  // refreshing or returning to the page never repeats it. Null until then.
  greetingSentAt: timestamp("greeting_sent_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export type Order = typeof orders.$inferSelect;
export type NewOrder = typeof orders.$inferInsert;

// Who authored a message in an order's confirmation conversation.
export type MessageSender = "customer" | "studio";

// Messages exchanged between the customer and the studio while a pending order
// is being confirmed. The thread is closed (read-only) once the order moves to
// the "confirmed" status.
export const orderMessages = pgTable(
  "order_messages",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    orderId: uuid("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    sender: text("sender").$type<MessageSender>().notNull(),
    // The message text. May be empty when the message is a photo-only
    // attachment — at least one of `body`/`photoUrl` is always present, enforced
    // in the tRPC layer (the conversation is best-effort about which it is).
    body: text("body").notNull(),
    // An optional photo shared in the conversation: its public Blob URL and the
    // original file name. Present only when a photo was attached and Blob storage
    // was configured; otherwise null. Mirrors the per-line-item photo fields on
    // orders so the studio and customer can swap reference images mid-thread.
    photoUrl: text("photo_url"),
    photo: text("photo"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [index("order_messages_order_id_idx").on(table.orderId)]
);

export type OrderMessage = typeof orderMessages.$inferSelect;
export type NewOrderMessage = typeof orderMessages.$inferInsert;

// Small key/value store for studio-editable site content (e.g. the automatic
// chat greeting, keyed per locale — see lib/orders/greeting.ts). Lets the team
// change copy from the admin portal without a code change or deploy.
export const siteSettings = pgTable("site_settings", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export type SiteSetting = typeof siteSettings.$inferSelect;
