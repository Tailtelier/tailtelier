import { AdminOrderDetail } from "@/components/AdminOrderDetail";
import { requireAdminPageSession } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function AdminOrderPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { user } = await requireAdminPageSession(`/orders/${id}`);
  return <AdminOrderDetail orderId={id} userEmail={user.email} />;
}
