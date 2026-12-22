"use client";

import { useEffect, useRef } from "react";
import { useTranslations } from "next-intl";
import { useOrderStatus } from "@/components/context/OrderStatusContext";
import { Stepper, type StepperVariant } from "@/components/Stepper";
import { OrderProgressCaption } from "@/components/ui/OrderDetailLayout";
import {
  ORDER_PROGRESS_STEPS,
  isMilestoneStep,
  orderProgressStep,
} from "@tailtelier/shared/orders/status";

// The order's lifecycle as a progress stepper (Paid → … → Delivered), driven by
// the order status. Renders nothing for an unrecognised status.
//
// TODO (separate ticket): cancelled orders should be shown by the stepper too.
// For now `orderProgressStep` returns null for "cancelled", so this also
// renders nothing for them, and the order page shows a plain "This order has
// been cancelled." line instead. Both the stepper UI (how a cancelled order
// looks) and this mapping need updating in that ticket.
//
// Inside an OrderStatusProvider it follows the live status (so confirming the
// design moves it on, animated), falling back to the `status` prop otherwise.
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
  const shared = useOrderStatus();
  const current = orderProgressStep(shared?.status ?? status);

  // After the customer's own confirm, glide the page back to the top, where
  // they first landed, so they see the stepper advance (its animation waits
  // until it's on screen). Only the stepper showing at this screen size acts,
  // so the desktop and phone steppers don't both scroll.
  const listRef = useRef<HTMLOListElement>(null);
  const revealCount = shared?.revealCount ?? 0;
  useEffect(() => {
    const el = listRef.current;
    if (!revealCount || !el || el.getClientRects().length === 0) return;
    if (window.scrollY === 0) return;
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
  }, [revealCount]);

  if (!current) return null;

  const stepper = (
    <Stepper
      ref={listRef}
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
      // A reached milestone (Design Confirmed, Delivered) is ticked and still:
      // nothing is "in progress" until the studio moves the order on.
      currentDone={isMilestoneStep(current)}
      pulse={!isMilestoneStep(current)}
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
