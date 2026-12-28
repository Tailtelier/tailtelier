import { AdminAuditClient } from "@/components/AdminAuditClient";
import { requireAdminPageSession } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function AdminAuditPage() {
  const { user } = await requireAdminPageSession("/audit");
  return <AdminAuditClient userEmail={user.email} />;
}
