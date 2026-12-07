"use client";

import { useId, useState } from "react";
import { useTranslations } from "next-intl";
import {
  OrderFoldAction,
  OrderFoldBody,
  OrderFoldRow,
  OrderFoldText,
  OrderFoldThumb,
} from "@/components/ui/OrderDetailLayout";

// The order Summary's contents, foldable on phones: a single row (photo, item,
// price and a "Details" toggle) with the rest of the summary opening below it.
// On wider screens the row is hidden and `children` always show.
export function OrderSummaryFold({
  thumbUrl,
  title,
  subtitle,
  hasDetails,
  children,
}: {
  thumbUrl?: string | null;
  title: string;
  subtitle?: string | null;
  /** False when the row already says everything — then it isn't a toggle. */
  hasDetails: boolean;
  children: React.ReactNode;
}) {
  const t = useTranslations("orders");
  const [open, setOpen] = useState(false);
  const bodyId = useId();

  const content = (
    <>
      <OrderFoldThumb aria-hidden="true">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {thumbUrl && <img src={thumbUrl} alt="" />}
      </OrderFoldThumb>
      <OrderFoldText>
        <strong>{title}</strong>
        {subtitle && <span>{subtitle}</span>}
      </OrderFoldText>
    </>
  );

  return (
    <>
      {hasDetails ? (
        <OrderFoldRow
          type="button"
          aria-expanded={open}
          aria-controls={bodyId}
          onClick={() => setOpen((o) => !o)}
        >
          {content}
          <OrderFoldAction data-open={open}>
            {open ? t("hideDetails") : t("details")}
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.4"
              aria-hidden="true"
            >
              <path d="M6 9l6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </OrderFoldAction>
        </OrderFoldRow>
      ) : (
        <OrderFoldRow as="div">{content}</OrderFoldRow>
      )}
      <OrderFoldBody id={bodyId} data-open={open}>
        {children}
      </OrderFoldBody>
    </>
  );
}
