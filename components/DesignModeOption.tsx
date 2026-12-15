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
} from "@/components/ui/DesignMode";
import { useCart } from "@/components/hooks/useCart";
import {
  DEFAULT_DESIGN_MODE,
  DESIGN_MODES,
  type DesignMode,
} from "@/lib/orders/design-mode";

/**
 * The order-level design choice ("Your design experience"): two radio cards,
 * Design with Us / Leave It to Us.
 *
 * Two ways to use it:
 *
 *  - **Cart** (no `onChange`): reads and writes the order-level value held by
 *    the cart (CartContext), persisted across visits.
 *  - **Product page** (`value` + `onChange`): a local selection that always
 *    starts at Design with Us and is only written to the cart when the product
 *    is added (see ProductBuyForm). `value` is `null` until the customer
 *    actively picks an option, so an untouched page never overrides the cart.
 *
 * With `confirm` (the product page), changes that affect the whole order are
 * confirmed in a modal first:
 *  - choosing Leave It to Us always asks (it applies to every piece);
 *  - choosing Design with Us asks when the cart already holds items set to
 *    Leave It to Us, since adding this piece would switch the whole order.
 *    Because Design with Us is shown selected by default, clicking it again
 *    counts as choosing it.
 */
export function DesignModeOption({
  idPrefix,
  confirm = false,
  compact = false,
  value,
  onChange,
}: {
  /** Unique per instance, so input names/ids don't collide when the product
   *  page and the cart drawer are both mounted. */
  idPrefix: string;
  confirm?: boolean;
  compact?: boolean;
  /** Product page only: the local selection, `null` while untouched. */
  value?: DesignMode | null;
  /** Product page only: makes the selection local instead of the cart's. */
  onChange?: (mode: DesignMode) => void;
}) {
  const t = useTranslations("designMode");
  const cart = useCart();
  const local = onChange !== undefined;
  const designMode: DesignMode = local
    ? (value ?? DEFAULT_DESIGN_MODE)
    : cart.designMode;
  const setDesignMode = onChange ?? cart.setDesignMode;
  // Which change the modal is confirming, if any.
  const [confirming, setConfirming] = useState<DesignMode | null>(null);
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

  // Picking Design with Us here would switch items already in the cart away
  // from Leave It to Us — unless the customer already confirmed that.
  const overridesCartSkip =
    local &&
    value !== "preview" &&
    cart.items.length > 0 &&
    cart.designMode === "skip";

  function needsConfirm(mode: DesignMode) {
    if (!confirm) return false;
    return mode === "skip" || overridesCartSkip;
  }

  function choose(mode: DesignMode) {
    if (mode === designMode) return;
    if (needsConfirm(mode)) {
      setConfirming(mode);
      return;
    }
    setDesignMode(mode);
    collapse();
  }

  // Re-picking the current option fires no change event. In the cart it folds
  // back to the summary; on the product page, re-picking the default Design
  // with Us is still an explicit choice that may need confirming.
  function repick(mode: DesignMode) {
    if (compact) return collapse();
    if (local && mode === "preview" && value !== "preview") {
      if (needsConfirm(mode)) setConfirming(mode);
      else setDesignMode(mode);
    }
  }

  // Cart only: fold the picker back to the one-line summary.
  function collapse() {
    if (!compact) return;
    refocusEdit.current = true;
    setEditing(false);
  }

  function confirmChange() {
    if (confirming) setDesignMode(confirming);
    setConfirming(null);
  }

  const name = `${idPrefix}-design-mode`;
  const legendId = `${idPrefix}-design-mode-legend`;
  const titleId = `${idPrefix}-design-mode-dialog-title`;
  const modalKey = confirming === "preview" ? "modalPreview" : "modal";

  if (compact && !editing) {
    return (
      <section aria-labelledby={legendId}>
        <BuyLabel id={legendId}>{t("label")}</BuyLabel>
        <DesignSummary>
          {designMode === "preview" ? <ChatIcon /> : <StudioCheckIcon />}
          <DesignOptionBody>
            <DesignOptionTitle>{t(`${designMode}.title`)}</DesignOptionTitle>
            <DesignOptionText>{t(`${designMode}.summary`)}</DesignOptionText>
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
        {DESIGN_MODES.map((mode) => (
          <DesignOption key={mode} data-mode={mode}>
            <input
              type="radio"
              name={name}
              value={mode}
              checked={designMode === mode}
              onChange={() => choose(mode)}
              onClick={() => mode === designMode && repick(mode)}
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

      {confirm && (
        <DesignDialog
          ref={dialogRef}
          aria-labelledby={titleId}
          // Escape / backdrop-less close paths all land here — treat as cancel.
          onClose={() => setConfirming(null)}
        >
          <h2 id={titleId}>{t(`${modalKey}.title`)}</h2>
          <p>
            {t.rich(`${modalKey}.body`, {
              strong: (c) => <strong>{c}</strong>,
            })}
          </p>
          <p>{t(`${modalKey}.studioReview`)}</p>
          <DesignDialogActions>
            <Button
              type="button"
              variant="ghost"
              onClick={() => setConfirming(null)}
            >
              {t(`${modalKey}.cancel`)}
            </Button>
            <Button type="button" variant="primary" onClick={confirmChange}>
              {t(`${modalKey}.confirm`)}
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
