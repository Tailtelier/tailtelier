import {
  bigint,
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import type { DesignMode } from "../orders/design-mode";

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

// Small pieces of site content the team edits from the admin portal, one row
// per setting. The value's shape belongs to the code that owns the key (e.g.
// chat-greeting.ts).
export const siteSettings = pgTable("site_settings", {
  key: text("key").primaryKey(),
  value: jsonb("value").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

// ---------------------------------------------------------------------------
// Studio Admin Authentication (Better Auth + TOTP 2FA + WebAuthn Passkeys +
// database-backed brute-force rate limiting). Namespaced under `admin_*` so
// studio admin identities stay cleanly separated from any future storefront
// customer tables.
// ---------------------------------------------------------------------------

export const adminUsers = pgTable("admin_users", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  twoFactorEnabled: boolean("two_factor_enabled").default(false),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export type AdminUser = typeof adminUsers.$inferSelect;
export type NewAdminUser = typeof adminUsers.$inferInsert;

export const adminSessions = pgTable(
  "admin_sessions",
  {
    id: text("id").primaryKey(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    token: text("token").notNull().unique(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    // Records how this session was established ("password", "totp",
    // "backup_code", "passkey", or "google") so the server-side MFA gate can
    // enforce that password-only sessions never bypass passkey or TOTP MFA.
    authMethod: text("auth_method"),
    userId: text("user_id")
      .notNull()
      .references(() => adminUsers.id, { onDelete: "cascade" }),
  },
  (table) => [index("admin_sessions_user_id_idx").on(table.userId)]
);

export type AdminSession = typeof adminSessions.$inferSelect;
export type NewAdminSession = typeof adminSessions.$inferInsert;

export const adminAccounts = pgTable(
  "admin_accounts",
  {
    id: text("id").primaryKey(),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => adminUsers.id, { onDelete: "cascade" }),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: timestamp("access_token_expires_at", {
      withTimezone: true,
    }),
    refreshTokenExpiresAt: timestamp("refresh_token_expires_at", {
      withTimezone: true,
    }),
    scope: text("scope"),
    password: text("password"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [index("admin_accounts_user_id_idx").on(table.userId)]
);

export type AdminAccount = typeof adminAccounts.$inferSelect;
export type NewAdminAccount = typeof adminAccounts.$inferInsert;

export const adminVerifications = pgTable(
  "admin_verifications",
  {
    id: text("id").primaryKey(),
    identifier: text("identifier").notNull(),
    value: text("value").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [index("admin_verifications_identifier_idx").on(table.identifier)]
);

export type AdminVerification = typeof adminVerifications.$inferSelect;

export const adminTwoFactors = pgTable(
  "admin_two_factors",
  {
    id: text("id").primaryKey(),
    secret: text("secret").notNull(),
    backupCodes: text("backup_codes").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => adminUsers.id, { onDelete: "cascade" }),
    verified: boolean("verified").default(true),
    failedVerificationCount: integer("failed_verification_count").default(0),
    lockedUntil: timestamp("locked_until", { withTimezone: true }),
  },
  (table) => [
    index("admin_two_factors_user_id_idx").on(table.userId),
    index("admin_two_factors_secret_idx").on(table.secret),
  ]
);

export type AdminTwoFactor = typeof adminTwoFactors.$inferSelect;

export const adminPasskeys = pgTable(
  "admin_passkeys",
  {
    id: text("id").primaryKey(),
    name: text("name"),
    publicKey: text("public_key").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => adminUsers.id, { onDelete: "cascade" }),
    credentialID: text("credential_id").notNull(),
    counter: integer("counter").notNull(),
    deviceType: text("device_type").notNull(),
    backedUp: boolean("backed_up").notNull(),
    transports: text("transports"),
    createdAt: timestamp("created_at", { withTimezone: true }),
    aaguid: text("aaguid"),
  },
  (table) => [
    index("admin_passkeys_user_id_idx").on(table.userId),
    index("admin_passkeys_credential_id_idx").on(table.credentialID),
  ]
);

export type AdminPasskey = typeof adminPasskeys.$inferSelect;

export const adminRateLimits = pgTable("admin_rate_limits", {
  id: text("id").primaryKey(),
  key: text("key").notNull().unique(),
  count: integer("count").notNull(),
  lastRequest: bigint("last_request", { mode: "number" }).notNull(),
});

export type AdminRateLimit = typeof adminRateLimits.$inferSelect;

// ---------------------------------------------------------------------------
// Studio Admin Audit Logging
// ---------------------------------------------------------------------------

export const ADMIN_AUDIT_ACTIONS = [
  "status_updated",
  "order_cancelled",
  "refund_issued",
  "tracking_updated",
  "confirmation_resent",
  "message_sent",
] as const;

export type AdminAuditAction = (typeof ADMIN_AUDIT_ACTIONS)[number];

// Immutable, append-only audit trail of sensitive actions performed in the
// studio admin portal. `orderId` uses `onDelete: "set null"` (never `cascade`)
// so audit entries survive even if an order row were ever removed, and remains
// nullable so future non-order admin actions can share this table.
export const adminAuditLogs = pgTable(
  "admin_audit_logs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    actorEmail: text("actor_email").notNull(),
    action: text("action").$type<AdminAuditAction>().notNull(),
    orderId: uuid("order_id").references(() => orders.id, {
      onDelete: "set null",
    }),
    payload: jsonb("payload")
      .$type<Record<string, unknown>>()
      .notNull()
      .default({}),
    ipAddress: text("ip_address"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("admin_audit_logs_order_id_idx").on(table.orderId),
    index("admin_audit_logs_actor_email_idx").on(table.actorEmail),
    index("admin_audit_logs_created_at_idx").on(table.createdAt),
  ]
);

export type AdminAuditLog = typeof adminAuditLogs.$inferSelect;
export type NewAdminAuditLog = typeof adminAuditLogs.$inferInsert;
