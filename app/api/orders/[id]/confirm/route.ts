import { NextResponse } from "next/server";
import { confirmOrder, getOrderById } from "@/lib/db/orders";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Confirm a pending order. Moves the order to "confirmed", which closes the
// conversation (the order page renders it read-only from then on).
export async function POST(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  const confirmed = await confirmOrder(id);
  if (confirmed) {
    return NextResponse.json({ status: confirmed.status });
  }

  // The guard didn't match: either the order is missing or it wasn't pending.
  const order = await getOrderById(id);
  if (!order) {
    return NextResponse.json({ error: "Order not found." }, { status: 404 });
  }
  return NextResponse.json(
    { error: "Order is not pending.", status: order.status },
    { status: 409 }
  );
}
