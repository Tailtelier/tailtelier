import { and, count, desc, eq, ilike, or, sql } from "drizzle-orm";
import { getDb } from "./index";
import {
  adminAuditLogs,
  type AdminAuditAction,
  type AdminAuditLog,
} from "./schema";

export type RecordAdminAuditLogInput = {
  actorEmail: string;
  action: AdminAuditAction;
  orderId?: string | null;
  payload?: Record<string, unknown>;
  ipAddress?: string | null;
};

export type ListAdminAuditLogsOptions = {
  /** Restrict to a single audited action type. */
  action?: AdminAuditAction;
  /** Restrict to entries referencing a specific order UUID. */
  orderId?: string;
  /**
   * Free-text search matched case-insensitively across actor email, IP address,
   * order number (`payload->>'orderNumber'`), and order UUID.
   */
  search?: string;
  /** Page size. When omitted, all matching rows are returned. */
  limit?: number;
  /** Row offset for pagination. Ignored unless `limit` is set. */
  offset?: number;
};

export type ListAdminAuditLogsResult = {
  logs: AdminAuditLog[];
  total: number;
};

// Append an immutable audit entry for a studio admin action.
//
// Append-only by design: this module intentionally exposes no update or delete
// helpers. Callers should `await` this before returning from serverless route
// handlers so the write completes before the runtime freezes. Errors are caught
// and logged rather than thrown so a transient audit write failure never
// falsely reports an already-committed order update, Stripe refund, or email
// send as failed.
export async function recordAdminAuditLog(
  input: RecordAdminAuditLogInput
): Promise<AdminAuditLog | null> {
  const actorEmail = input.actorEmail.trim().toLowerCase();
  const orderId = input.orderId ?? null;
  const payload = input.payload ?? {};
  const ipAddress = input.ipAddress?.trim() || null;

  try {
    const rows = await getDb()
      .insert(adminAuditLogs)
      .values({
        actorEmail,
        action: input.action,
        orderId,
        payload,
        ipAddress,
      })
      .returning();
    return rows[0] ?? null;
  } catch (err) {
    console.error("[audit] Failed to record admin audit log", {
      actorEmail,
      action: input.action,
      orderId,
      error: err instanceof Error ? err.message : String(err),
    });
    return null;
  }
}

// Read audit entries for a single order, newest first.
export async function listAuditLogsForOrder(
  orderId: string
): Promise<AdminAuditLog[]> {
  return getDb()
    .select()
    .from(adminAuditLogs)
    .where(eq(adminAuditLogs.orderId, orderId))
    .orderBy(desc(adminAuditLogs.createdAt), desc(adminAuditLogs.id));
}

// Paginated, filterable studio-wide audit log listing, newest first. Returns
// the requested page along with the total matching count so the UI can render
// pagination controls without a second round-trip.
export async function listAdminAuditLogs(
  opts: ListAdminAuditLogsOptions = {}
): Promise<ListAdminAuditLogsResult> {
  const db = getDb();

  const filters = [];
  if (opts.action) filters.push(eq(adminAuditLogs.action, opts.action));
  if (opts.orderId) filters.push(eq(adminAuditLogs.orderId, opts.orderId));
  if (opts.search) {
    const term = `%${opts.search}%`;
    filters.push(
      or(
        ilike(adminAuditLogs.actorEmail, term),
        ilike(adminAuditLogs.ipAddress, term),
        sql`${adminAuditLogs.payload}->>'orderNumber' ilike ${term}`,
        sql`${adminAuditLogs.orderId}::text ilike ${term}`
      )
    );
  }
  const where = filters.length ? and(...filters) : undefined;

  const page = db
    .select()
    .from(adminAuditLogs)
    .where(where)
    .orderBy(desc(adminAuditLogs.createdAt), desc(adminAuditLogs.id))
    .$dynamic();
  if (opts.limit != null) page.limit(opts.limit).offset(opts.offset ?? 0);

  const [rows, totals] = await Promise.all([
    page,
    db.select({ value: count() }).from(adminAuditLogs).where(where),
  ]);

  return { logs: rows, total: totals[0]?.value ?? 0 };
}
