import { isOrderStatus, orderStatusLabel } from "@/lib/orders/status";

// Presentational status pill for an order. Known lifecycle states get a
// dedicated style (driven by the shared status module so labels stay in sync);
// anything else falls back to a neutral label.
export function OrderStatusBadge({ status }: { status: string }) {
  const variant = isOrderStatus(status) ? status : "neutral";
  return (
    <span className={`order-status order-status-${variant}`}>
      {orderStatusLabel(status)}
    </span>
  );
}
