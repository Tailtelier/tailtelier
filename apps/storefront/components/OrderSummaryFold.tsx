"use client";

import { useId, useState } from "react";
import { useTranslations } from "next-intl";
import type { OrderItem } from "@tailtelier/shared/db/schema";
import { safeBlobPhotoUrl } from "@tailtelier/shared/safe-url";
import {
  OrderFoldAction,
  OrderFoldBody,
  OrderFoldPrice,
  OrderFoldRow,
  OrderFoldText,
  OrderFoldThumb,
} from "@/components/ui/OrderDetailLayout";

type FoldItem = Pick<OrderItem, "name" | "metal" | "quantity" | "photoUrl">;

// The order Summary's contents, foldable on phones: a single row (photo, item,
// price and a "Details" toggle) with the rest of the summary (`children`)
// opening below it. On wider screens the row is hidden and `children` always
// show.
//
// A single item is named in the row ("Pet Portrait Pendant", "Sterling silver
// × 1 · 129.00 USD"); several are counted ("2 items", "258.00 USD").
export function OrderSummaryFold({
  items,
  total,
  hasMoreDetails,
  children,
}: {
  items: readonly FoldItem[];
  /** The formatted order total, shown once in the row. */
  total: string | null;
  /** Whether `children` hold anything beyond the items (shipping, tracking). */
  hasMoreDetails: boolean;
  children: React.ReactNode;
}) {
  const t = useTranslations("orders");
  const [open, setOpen] = useState(false);
  const bodyId = useId();

  const single = items.length === 1 ? items[0] : undefined;
  const thumbUrl = safeBlobPhotoUrl(items[0]?.photoUrl);
  const title = single ? single.name : t("itemCount", { count: items.length });
  const detail = single ? `${single.metal ? `${single.metal} ` : ""}× ${single.quantity}` : null;
  // With one item the row says it all, unless there's a photo, shipping or
  // tracking to open up.
  const hasDetails = !single || !!thumbUrl || hasMoreDetails;

  const content = (
    <>
      <OrderFoldThumb aria-hidden="true">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {thumbUrl && <img src={thumbUrl} alt="" />}
      </OrderFoldThumb>
      <OrderFoldText>
        <strong>{title}</strong>
        {(detail || total) && (
          <span>
            {detail}
            {detail && total && " · "}
            {total && <OrderFoldPrice>{total}</OrderFoldPrice>}
          </span>
        )}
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
