"use client";

import { useTranslations } from "next-intl";
import { Stepper } from "@/components/Stepper";
import { ORDER_PROGRESS_STEPS, orderProgressStep } from "@/lib/orders/status";

// The order's lifecycle as a progress stepper (Paid → … → Delivered), driven by
// the order status. Renders nothing for orders that aren't on the normal path
// (cancelled or an unrecognised status) — the caller shows the status badge
// for those instead.
export function OrderProgress({
  status,
  className,
}: {
  status: string;
  className?: string;
}) {
  const t = useTranslations("orderProgress");
  const current = orderProgressStep(status);
  if (!current) return null;

  return (
    <Stepper
      className={className}
      steps={ORDER_PROGRESS_STEPS.map((key) => ({ key, label: t(`steps.${key}`) }))}
      current={current}
      ariaLabel={t("label")}
      stateLabels={{
        completed: t("state.completed"),
        current: t("state.current"),
        upcoming: t("state.upcoming"),
      }}
      // A delivered order is finished: nothing left to show as "in progress".
      pulse={current !== "delivered"}
    />
  );
}
