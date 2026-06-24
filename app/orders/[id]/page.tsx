import Link from "next/link";
import { notFound } from "next/navigation";
import {
  OrderConversation,
  type ConversationMessage,
} from "@/components/OrderConversation";
import { OrderStatusBadge } from "@/components/OrderStatusBadge";
import { getOrderById } from "@/lib/db/orders";
import { getMessagesForOrder } from "@/lib/db/messages";

export const dynamic = "force-dynamic";

function formatMoney(amount: number | null, currency: string | null) {
  if (amount == null) return null;
  const value = (amount / 100).toFixed(2);
  return currency ? `${value} ${currency.toUpperCase()}` : `$${value}`;
}

export default async function OrderPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const order = await getOrderById(id);
  if (!order) notFound();

  const messages = await getMessagesForOrder(id);
  const initialMessages: ConversationMessage[] = messages.map((m) => ({
    id: m.id,
    sender: m.sender,
    body: m.body,
  }));

  const total = formatMoney(order.amountTotal, order.currency);
  const placed = order.createdAt
    ? new Date(order.createdAt).toLocaleDateString(undefined, {
        year: "numeric",
        month: "long",
        day: "numeric",
      })
    : null;

  return (
    <main>
      <section className="section">
        <div className="container order-page">
          <nav className="crumbs" aria-label="Breadcrumb">
            <Link href="/shop">Shop</Link>
            <span>/</span>
            <span>Your order</span>
          </nav>

          <header className="order-header">
            <div>
              <p className="eyebrow">Order #{order.id.slice(0, 8)}</p>
              <h1>Your order</h1>
              {placed && (
                <p className="order-meta">Placed {placed}</p>
              )}
            </div>
            <OrderStatusBadge status={order.status} />
          </header>

          <div className="order-grid">
            <div className="order-summary">
              <h2>Summary</h2>
              <ul className="order-items">
                {order.items.map((item, i) => (
                  <li key={i}>
                    <span>
                      {item.name}
                      {item.metal ? ` · ${item.metal}` : ""} × {item.quantity}
                    </span>
                    <span>{formatMoney(item.unitAmount, order.currency)}</span>
                  </li>
                ))}
              </ul>
              {total && (
                <p className="order-total">
                  <span>Total</span>
                  <strong>{total}</strong>
                </p>
              )}
              {order.shipping?.name && (
                <p className="order-ship">Shipping to {order.shipping.name}</p>
              )}
            </div>

            <div className="order-conversation">
              <h2>
                {order.status === "pending"
                  ? "Confirm your order"
                  : "Conversation"}
              </h2>
              <p className="order-meta">
                {order.status === "pending"
                  ? "Chat with our studio about engraving details, then confirm when you're ready."
                  : "Chat with our studio about your order — we'll reply here as it progresses."}
              </p>
              <OrderConversation
                orderId={order.id}
                initialStatus={order.status}
                initialMessages={initialMessages}
              />
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
