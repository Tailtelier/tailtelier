// Presentational status pill for an order. Known states get a dedicated style;
// anything else falls back to a neutral label.
const LABELS: Record<string, string> = {
  pending: "Pending confirmation",
  confirmed: "Confirmed",
};

export function OrderStatusBadge({ status }: { status: string }) {
  const label = LABELS[status] ?? status;
  const variant =
    status === "pending" || status === "confirmed" ? status : "neutral";
  return (
    <span className={`order-status order-status-${variant}`}>{label}</span>
  );
}
