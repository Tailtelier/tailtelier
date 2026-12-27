import { desc, eq } from "drizzle-orm";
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
    .orderBy(desc(adminAuditLogs.createdAt));
}
