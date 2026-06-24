import { NextResponse } from "next/server";
import { getOrderById } from "@/lib/db/orders";
import { createMessage, getMessagesForOrder } from "@/lib/db/messages";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// The order's status alongside its messages. This is what the order page polls
// to keep the conversation (and the read-only state) live.
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const order = await getOrderById(id);
  if (!order) {
    return NextResponse.json({ error: "Order not found." }, { status: 404 });
  }
  const messages = await getMessagesForOrder(id);
  return NextResponse.json({ status: order.status, messages });
}

// Post a new customer message. Closed once the order is confirmed.
export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const order = await getOrderById(id);
  if (!order) {
    return NextResponse.json({ error: "Order not found." }, { status: 404 });
  }
  if (order.status !== "pending") {
    return NextResponse.json(
      { error: "This conversation is closed." },
      { status: 409 }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const text =
    typeof (body as { body?: unknown })?.body === "string"
      ? (body as { body: string }).body.trim()
      : "";
  if (!text) {
    return NextResponse.json(
      { error: "Message cannot be empty." },
      { status: 400 }
    );
  }

  const message = await createMessage({
    orderId: id,
    sender: "customer",
    body: text,
  });
  return NextResponse.json({ message }, { status: 201 });
}
