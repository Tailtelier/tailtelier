import { AdminOrdersClient } from "@/components/AdminOrdersClient";
import { requireAdminPageSession } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function AdminOrdersPage() {
  const { user } = await requireAdminPageSession("/orders");
  return <AdminOrdersClient userEmail={user.email} />;
}
