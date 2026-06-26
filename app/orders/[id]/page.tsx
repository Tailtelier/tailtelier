import Link from "next/link";
import { notFound } from "next/navigation";
import {
  OrderConversation,
  type ConversationMessage,
} from "@/components/OrderConversation";
import { OrderStatusBadge } from "@/components/OrderStatusBadge";
import { Eyebrow } from "@/components/ui/Eyebrow";
import { TrackShipmentButton } from "@/components/TrackShipmentButton";
import {
  OrderGrid,
  OrderHeader,
  OrderItems,
  OrderItemMain,
  OrderItemThumb,
  OrderMeta,
  OrderPage,
  OrderSectionTitle,
  OrderShip,
  OrderSummary,
  OrderTotal,
} from "@/components/ui/OrderDetailLayout";
import { getOrderById } from "@/lib/db/orders";
import { getMessagesForOrder } from "@/lib/db/messages";
import { safeHttpUrl } from "@/lib/safe-url";
import { Section } from "@/components/ui/Section";
import { Breadcrumb } from "@/components/ui/Breadcrumb";

export const dynamic = "force-dynamic";

function formatMoney(amount: number | null, currency: string | null) {
  if (amount == null) return null;
  const value = (amount / 100).toFixed(2);
  return currency ? `${value} ${currency.toUpperCase()}` : `$${value}`;
}

export default async function OrderDetailPage({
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
      <Section>
        <OrderPage>
          <Breadcrumb aria-label="Breadcrumb">
            <Link href="/shop">Shop</Link>
            <span>/</span>
            <span>Your order</span>
          </Breadcrumb>

          <OrderHeader>
            <div>
              <Eyebrow>Order #{order.id.slice(0, 8)}</Eyebrow>
              <h1>Your order</h1>
              {placed && <OrderMeta>Placed {placed}</OrderMeta>}
            </div>
            <OrderStatusBadge status={order.status} />
          </OrderHeader>

          <OrderGrid>
            <OrderSummary>
              <OrderSectionTitle>Summary</OrderSectionTitle>
              <OrderItems>
                {order.items.map((item, i) => {
                  const photoUrl = safeHttpUrl(item.photoUrl);
                  return (
                  <li key={i}>
                    <OrderItemMain>
                      {photoUrl && (
                        <OrderItemThumb
                          href={photoUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          title="View full size"
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={photoUrl}
                            alt={item.photo ?? "Your uploaded photo"}
                          />
                        </OrderItemThumb>
                      )}
                      <span>
                        {item.name}
                        {item.metal ? ` · ${item.metal}` : ""} × {item.quantity}
                      </span>
                    </OrderItemMain>
                    <span>{formatMoney(item.unitAmount, order.currency)}</span>
                  </li>
                  );
                })}
              </OrderItems>
              {total && (
                <OrderTotal>
                  <span>Total</span>
                  <strong>{total}</strong>
                </OrderTotal>
              )}
              {order.shipping?.name && (
                <OrderShip>Shipping to {order.shipping.name}</OrderShip>
              )}
              {order.trackingUrl && (
                <TrackShipmentButton
                  url={order.trackingUrl}
                  style={{ marginTop: 16 }}
                />
              )}
            </OrderSummary>

            <div>
              <OrderSectionTitle>
                {order.status === "pending"
                  ? "Confirm your order"
                  : "Conversation"}
              </OrderSectionTitle>
              <OrderMeta>
                {order.status === "pending"
                  ? "Chat with our studio about engraving details, then confirm when you're ready."
                  : "Chat with our studio about your order — we'll reply here as it progresses."}
              </OrderMeta>
              <OrderConversation
                orderId={order.id}
                initialStatus={order.status}
                initialMessages={initialMessages}
              />
            </div>
          </OrderGrid>
        </OrderPage>
      </Section>
    </main>
  );
}
