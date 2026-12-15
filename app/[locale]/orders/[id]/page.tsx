import { cookies } from "next/headers";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { OrderAccessForm } from "@/components/OrderAccessForm";
import {
  OrderConversation,
  type ConversationMessage,
} from "@/components/OrderConversation";
import { OrderSummaryFold } from "@/components/OrderSummaryFold";
import { OrderStatusProvider } from "@/components/context/OrderStatusContext";
import { OrderProgress } from "@/components/OrderProgress";
import { Eyebrow } from "@/components/ui/Eyebrow";
import { TrackShipmentButton } from "@/components/TrackShipmentButton";
import {
  OrderFoldPhotoLink,
  OrderGrid,
  OrderHeader,
  OrderHeaderProgress,
  OrderItems,
  OrderItemMain,
  OrderItemPrice,
  OrderItemText,
  OrderItemThumb,
  OrderMeta,
  OrderPage,
  OrderSectionTitle,
  OrderShip,
  OrderSummary,
  OrderSummaryProgress,
  OrderTotal,
} from "@/components/ui/OrderDetailLayout";
import { getOrderByPublicRef } from "@/lib/db/orders";
import { getMessagesForOrder, toMessageDto } from "@/lib/db/messages";
import { postGreetingOnce } from "@/lib/db/greeting";
import {
  ORDER_COOKIE,
  orderAccessSecret,
  verifyOrderAccess,
} from "@/lib/orders/access";
import { safeHttpUrl } from "@/lib/safe-url";
import { orderProgressStep } from "@/lib/orders/status";
import { customerConfirmsDesign } from "@/lib/orders/design-mode";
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

  // Viewing an order requires proof of the email it was placed with: a signed
  // access cookie scoped to this order (set once the customer enters a matching
  // email — see lib/orders/access.ts and the lookup action). Without it, show the
  // email gate instead of the order. The same gate renders whether the order is
  // missing or just unauthorized, so the reference space can't be probed for
  // which orders exist.
  const secret = orderAccessSecret();
  const token = (await cookies()).get(ORDER_COOKIE)?.value;
  const authorized =
    !!order &&
    !!secret &&
    (await verifyOrderAccess(token, order.id, secret, Date.now()));

  if (!order || !authorized) {
    return (
      <main>
        <Section>
          <OrderPage>
            <Breadcrumb aria-label={t("orders.breadcrumbAriaLabel")}>
              <Link href="/shop">{t("common.shop")}</Link>
              <span>/</span>
              <span>{t("orders.breadcrumbManage")}</span>
            </Breadcrumb>
            <OrderHeader>
              <div>
                <Eyebrow>{t("orders.manageEyebrow")}</Eyebrow>
                <h1>{t("orders.gateTitle")}</h1>
                <OrderMeta>{t("orders.gateLead")}</OrderMeta>
              </div>
            </OrderHeader>
            <OrderAccessForm lockedRef={id} />
          </OrderPage>
        </Section>
      </main>
    );
  }

  let messages = await getMessagesForOrder(order.id);
  // On the customer's first visit, post the automatic greeting that lists what
  // we can personalize (once per order — see lib/db/greeting.ts). Re-read so it
  // lands in its place at the top of the thread in this very first render.
  if (await postGreetingOnce(order, messages, locale)) {
    messages = await getMessagesForOrder(order.id);
  }
  const initialMessages: ConversationMessage[] = messages.map(toMessageDto);

  // Design-preview orders wait for the customer to confirm while pending;
  // orders that skipped design confirmation are confirmed by the studio.
  const customerConfirms = customerConfirmsDesign(order.designMode);

  const total = formatMoney(order.amountTotal, order.currency);
  const placed = order.createdAt
    ? new Date(order.createdAt).toLocaleDateString(undefined, {
        year: "numeric",
        month: "long",
        day: "numeric",
      })
    : null;

  // A single item's photo, linked from the phone fold (its item line, which
  // carries the full-size link on wider screens, is folded away there).
  const singleItem = order.items.length === 1;
  const singlePhoto = singleItem ? safeHttpUrl(order.items[0]?.photoUrl) : null;
  const onProgressPath = !!orderProgressStep(order.status);

  return (
    <main>
      <Section>
        <OrderPage>
          <OrderStatusProvider initialStatus={order.status}>
            <Breadcrumb aria-label={t("orders.breadcrumbAriaLabel")}>
              <Link href="/shop">{t("common.shop")}</Link>
              <span>/</span>
              <span>{t("orders.breadcrumbYourOrder")}</span>
            </Breadcrumb>

            <OrderHeader>
              <div>
                <Eyebrow>
                  {t("orders.orderNumber", { id: order.orderNumber })}
                </Eyebrow>
                <h1>{t("orders.yourOrder")}</h1>
                {placed && (
                  <OrderMeta>{t("orders.placed", { date: placed })}</OrderMeta>
                )}
                {order.status === "cancelled" && (
                  <OrderMeta>{t("orders.cancelledNotice")}</OrderMeta>
                )}
              </div>
              {onProgressPath && (
                <OrderHeaderProgress>
                  <OrderProgress status={order.status} />
                </OrderHeaderProgress>
              )}
            </OrderHeader>

            <OrderGrid>
              <OrderSummary>
                <OrderSectionTitle>{t("orders.summary")}</OrderSectionTitle>
                <OrderSummaryFold
                  items={order.items}
                  total={total}
                  // The design-preview line below is always shown, so there
                  // is always something behind the Details toggle.
                  hasMoreDetails
                >
                  <OrderItems data-single={singleItem}>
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
                                title={t("orders.viewFullSize")}
                              >
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img
                                  src={photoUrl}
                                  alt={
                                    item.photo ??
                                    t("orders.uploadedPhotoAltFallback")
                                  }
                                />
                              </OrderItemThumb>
                            )}
                            <OrderItemText>
                              <strong>{item.name}</strong>
                              <span>
                                {item.metal ? `${item.metal} ` : ""}×{" "}
                                {item.quantity}
                              </span>
                              <OrderItemPrice>
                                {formatMoney(item.unitAmount, order.currency)}
                              </OrderItemPrice>
                            </OrderItemText>
                          </OrderItemMain>
                        </li>
                      );
                    })}
                  </OrderItems>
                  {total && (
                    <OrderTotal>
                      <span>{t("orders.total")}</span>
                      <strong>{total}</strong>
                    </OrderTotal>
                  )}
                  <OrderShip>
                    {customerConfirms
                      ? t("orders.designPreviewRequested")
                      : t("orders.designPreviewSkipped")}
                  </OrderShip>
                  {order.shipping?.name && (
                    <OrderShip>
                      {t("orders.shippingTo", { name: order.shipping.name })}
                    </OrderShip>
                  )}
                  {singlePhoto && (
                    <OrderFoldPhotoLink
                      href={singlePhoto}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {t("orders.viewPhoto")}
                    </OrderFoldPhotoLink>
                  )}
                  {order.trackingUrl && (
                    <TrackShipmentButton
                      url={order.trackingUrl}
                      style={{ marginTop: 16 }}
                    />
                  )}
                </OrderSummaryFold>
                {onProgressPath && (
                  <OrderSummaryProgress>
                    <OrderProgress status={order.status} variant="compact" />
                  </OrderSummaryProgress>
                )}
              </OrderSummary>

              <OrderConversation
                orderId={order.id}
                initialStatus={order.status}
                initialMessages={initialMessages}
                customerConfirms={customerConfirms}
              />
            </OrderGrid>
          </OrderStatusProvider>
        </OrderPage>
      </Section>
    </main>
  );
}
