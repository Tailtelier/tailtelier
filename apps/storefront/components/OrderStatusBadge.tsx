"use client";

import { useTranslations } from "next-intl";
import { isOrderStatus } from "@tailtelier/shared/orders/status";
import { OrderStatusBadge as SharedOrderStatusBadge } from "@tailtelier/shared/ui/OrderStatusBadge";

// Localized wrapper around the shared status pill. Keeps i18n strictly inside
// the storefront while sharing the status palette and styling with apps/admin.
export function OrderStatusBadge({ status }: { status: string }) {
  const t = useTranslations("orderStatus");
  const label = isOrderStatus(status) ? t(status) : status;
  return <SharedOrderStatusBadge status={status} label={label} />;
}
