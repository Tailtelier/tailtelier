"use client";

import { useTranslations } from "next-intl";
import { Stepper, type StepperVariant } from "@/components/Stepper";
import { OrderProgressCaption } from "@/components/ui/OrderDetailLayout";
import { ORDER_PROGRESS_STEPS, orderProgressStep } from "@/lib/orders/status";

// The order's lifecycle as a progress stepper (Paid → … → Delivered), driven by
// the order status. Renders nothing for orders that aren't on the normal path
// (cancelled or an unrecognised status) — the caller shows the status badge
// for those instead.
//
// `variant="compact"` (phones) shows small dots without labels, followed by a
// caption naming the current step ("Design & Chat · Step 2 of 6").
export function OrderProgress({
  status,
  variant = "default",
  className,
}: {
  status: string;
  variant?: StepperVariant;
  className?: string;
}) {
  const t = useTranslations("orderProgress");
  const current = orderProgressStep(status);
  if (!current) return null;

  const stepper = (
    <Stepper
      className={className}
      variant={variant}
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

  if (variant !== "compact") return stepper;

  return (
    <>
      {stepper}
      {/* The list above already announces each step's state to screen
          readers, so this visual summary is hidden from them. */}
      <OrderProgressCaption aria-hidden="true">
        <strong>{t(`steps.${current}`)}</strong>{" "}
        <span>
          ·{" "}
          {t("stepOf", {
            current: ORDER_PROGRESS_STEPS.indexOf(current) + 1,
            total: ORDER_PROGRESS_STEPS.length,
          })}
        </span>
      </OrderProgressCaption>
    </>
  );
}
