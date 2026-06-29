import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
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
import { getOrderByPublicRef } from "@/lib/db/orders";
import { getMessagesForOrder, toMessageDto } from "@/lib/db/messages";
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
  params: Promise<{ locale: string; id: string }>;
}) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  const t = await getTranslations();
  // `id` is the customer-facing reference (the short order number, or a legacy
  // UUID from older email links). Resolve it to the order, then key everything
  // else off the order's real UUID primary key.
  const order = await getOrderByPublicRef(id);
  if (!order) notFound();

  const messages = await getMessagesForOrder(order.id);
  const initialMessages: ConversationMessage[] = messages.map(toMessageDto);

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
          <Breadcrumb aria-label={t("Orders.breadcrumbAriaLabel")}>
            <Link href="/shop">{t("Common.shop")}</Link>
            <span>/</span>
            <span>{t("Orders.breadcrumbYourOrder")}</span>
          </Breadcrumb>

          <OrderHeader>
            <div>
              <Eyebrow>{t("Orders.orderNumber", { id: order.orderNumber })}</Eyebrow>
              <h1>{t("Orders.yourOrder")}</h1>
              {placed && <OrderMeta>{t("Orders.placed", { date: placed })}</OrderMeta>}
            </div>
            <OrderStatusBadge status={order.status} />
          </OrderHeader>

          <OrderGrid>
            <OrderSummary>
              <OrderSectionTitle>{t("Orders.summary")}</OrderSectionTitle>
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
                          title={t("Orders.viewFullSize")}
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={photoUrl}
                            alt={item.photo ?? t("Orders.uploadedPhotoAltFallback")}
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
                  <span>{t("Orders.total")}</span>
                  <strong>{total}</strong>
                </OrderTotal>
              )}
              {order.shipping?.name && (
                <OrderShip>
                  {t("Orders.shippingTo", { name: order.shipping.name })}
                </OrderShip>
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
                  ? t("Orders.confirmYourOrder")
                  : t("Orders.conversation")}
              </OrderSectionTitle>
              <OrderMeta>
                {order.status === "pending"
                  ? t("Orders.confirmPrompt")
                  : t("Orders.conversationPrompt")}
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
