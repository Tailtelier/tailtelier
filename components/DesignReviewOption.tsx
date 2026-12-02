"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/Button";
import { BuyLabel } from "@/components/ui/BuyForm";
import {
  DesignDialog,
  DesignDialogActions,
  DesignOption,
  DesignOptionBody,
  DesignOptionDot,
  DesignOptions,
  DesignOptionsIntro,
  DesignOptionsNote,
  DesignOptionText,
  DesignOptionTitle,
  DesignSummary,
  DesignSummaryEdit,
  DesignSummaryNote,
} from "@/components/ui/DesignReview";
import { useCart } from "@/components/hooks/useCart";
import {
  DESIGN_REVIEW_MODES,
  type DesignReview,
} from "@/lib/orders/design-review";

/**
 * The order-level design choice ("Your design experience"): two radio cards,
 * Design with Us / Leave It to Us. Reads and writes the single value held by
 * the cart (CartContext), so the product page and the cart drawer always show —
 * and change — the same setting.
 *
 * With `confirmSkip` (the product page), choosing Leave It to Us first opens a
 * modal explaining that it applies to the whole order, not just this product;
 * the change only takes effect if the customer confirms. Switching back to
 * Design with Us never needs confirming.
 */
export function DesignReviewOption({
  idPrefix,
  confirmSkip = false,
  compact = false,
}: {
  /** Unique per instance, so input names/ids don't collide when the product
   *  page and the cart drawer are both mounted. */
  idPrefix: string;
  confirmSkip?: boolean;
  compact?: boolean;
}) {
  const t = useTranslations("designReview");
  const { designReview, setDesignReview } = useCart();
  const [confirming, setConfirming] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [editing, setEditing] = useState(false);
  const editRef = useRef<HTMLButtonElement>(null);
  const refocusEdit = useRef(false);

  // After folding back to the summary, return focus to Edit so keyboard users
  // don't lose their place.
  useEffect(() => {
    if (!editing && refocusEdit.current) {
      refocusEdit.current = false;
      editRef.current?.focus();
    }
  }, [editing]);

  // Drive the native <dialog> from state: showModal() gives us the backdrop,
  // focus containment and Escape handling.
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (confirming && !dialog.open) dialog.showModal?.();
    if (!confirming && dialog.open) dialog.close?.();
  }, [confirming]);

  function choose(mode: DesignReview) {
    if (mode === designReview) return;
    if (mode === "skip" && confirmSkip) {
      setConfirming(true);
      return;
    }
    setDesignReview(mode);
    collapse();
  }

  // Cart only: fold the picker back to the one-line summary.
  function collapse() {
    if (!compact) return;
    refocusEdit.current = true;
    setEditing(false);
  }

  function confirmChange() {
    setDesignReview("skip");
    setConfirming(false);
  }

  const name = `${idPrefix}-design-review`;
  const legendId = `${idPrefix}-design-review-legend`;
  const titleId = `${idPrefix}-design-review-dialog-title`;

  if (compact && !editing) {
    return (
      <section aria-labelledby={legendId}>
        <BuyLabel id={legendId}>{t("label")}</BuyLabel>
        <DesignSummary>
          {designReview === "preview" ? <ChatIcon /> : <StudioCheckIcon />}
          <DesignOptionBody>
            <DesignOptionTitle>{t(`${designReview}.title`)}</DesignOptionTitle>
            <DesignOptionText>{t(`${designReview}.summary`)}</DesignOptionText>
          </DesignOptionBody>
          <DesignSummaryEdit
            ref={editRef}
            type="button"
            aria-label={t("editLabel")}
            onClick={() => setEditing(true)}
          >
            {t("edit")}
          </DesignSummaryEdit>
        </DesignSummary>
        <DesignSummaryNote>{t("cartNote")}</DesignSummaryNote>
      </section>
    );
  }

  return (
    <>
      <DesignOptions aria-labelledby={legendId}>
        <BuyLabel as="legend" id={legendId}>
          {t("label")}
        </BuyLabel>
        <DesignOptionsIntro>{t("intro")}</DesignOptionsIntro>
        {DESIGN_REVIEW_MODES.map((mode) => (
          <DesignOption key={mode} data-mode={mode}>
            <input
              type="radio"
              name={name}
              value={mode}
              checked={designReview === mode}
              onChange={() => choose(mode)}
              // Re-picking the current option fires no change event; in the
              // cart it should still fold back to the summary.
              onClick={() => mode === designReview && collapse()}
            />
            <DesignOptionDot aria-hidden="true" />
            <DesignOptionBody>
              <DesignOptionTitle>{t(`${mode}.title`)}</DesignOptionTitle>
              <DesignOptionText>{t(`${mode}.description`)}</DesignOptionText>
            </DesignOptionBody>
          </DesignOption>
        ))}
        <DesignOptionsNote>
          <InfoIcon />
          {t("orderLevelNote")}
        </DesignOptionsNote>
      </DesignOptions>

      {confirmSkip && (
        <DesignDialog
          ref={dialogRef}
          aria-labelledby={titleId}
          // Escape / backdrop-less close paths all land here — treat as cancel.
          onClose={() => setConfirming(false)}
        >
          <h2 id={titleId}>{t("modal.title")}</h2>
          <p>{t.rich("modal.body", { strong: (c) => <strong>{c}</strong> })}</p>
          <p>{t("modal.studioReview")}</p>
          <DesignDialogActions>
            <Button
              type="button"
              variant="ghost"
              onClick={() => setConfirming(false)}
            >
              {t("modal.cancel")}
            </Button>
            <Button type="button" variant="primary" onClick={confirmChange}>
              {t("modal.confirm")}
            </Button>
          </DesignDialogActions>
        </DesignDialog>
      )}
    </>
  );
}

// Small circled "i" before the order-wide note; inline stroke SVG in
// currentColor, like the app's other icons (no icon-library dependency).
function InfoIcon() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      style={{ flexShrink: 0 }}
    >
      <circle cx="12" cy="12" r="9.5" stroke="currentColor" strokeWidth="1.8" />
      <path
        d="M12 11v6M12 7.5v.01"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

// Speech bubble for Design with Us (a conversation with the studio).
function ChatIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M12 4c4.7 0 8 2.9 8 6.6S16.7 17.2 12 17.2c-.9 0-1.8-.1-2.6-.3L5 19.5l1.1-3.6C4.8 14.7 4 12.8 4 10.6 4 6.9 7.3 4 12 4z"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
    </svg>
  );
}

// Check badge for Leave It to Us: the studio designs and approves it for
// you — reads as "handled and checked", which a sparkle didn't.
function StudioCheckIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M12 3l2.1 1.5 2.6-.1.8 2.5 2.1 1.5-.8 2.5.8 2.5-2.1 1.5-.8 2.5-2.6-.1L12 21l-2.1-1.5-2.6.1-.8-2.5-2.1-1.5.8-2.5-.8-2.5 2.1-1.5.8-2.5 2.6.1L12 3z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path
        d="M8.8 12.2l2.2 2.2 4.3-4.5"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
