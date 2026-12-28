"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/Button";
import { BuyLabel } from "@/components/ui/BuyForm";
import {
  DesignDialog,
  DesignDialogActions,
  DesignDialogClose,
  DesignDialogFootnote,
  DesignDialogLead,
  DesignDialogList,
  DesignDialogScope,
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
import { DESIGN_MODES, type DesignMode } from "@tailtelier/shared/orders/design-mode";

/**
 * The order-level design choice ("Your design experience"): two radio cards,
 * Design with Us / Leave It to Us. Selecting an option never asks for
 * confirmation; the product page confirms on Add to Cart instead (see
 * `DesignModeConfirmDialog` and ProductBuyForm).
 *
 * Two ways to use it:
 *
 *  - **Cart** (no `onChange`): reads and writes the order-level value held by
 *    the cart (CartContext), persisted across visits.
 *  - **Product page** (`value` + `onChange`): a local selection that mirrors
 *    the cart's value and is only written to the cart when the product is
 *    added. `value` is `null` until the cart has hydrated, so no option is
 *    shown selected rather than flashing the default before the cart's choice.
 */
export function DesignModeOption({
  idPrefix,
  compact = false,
  value,
  onChange,
}: {
  /** Unique per instance, so input names/ids don't collide when the product
   *  page and the cart drawer are both mounted. */
  idPrefix: string;
  compact?: boolean;
  /** Product page only: the local selection, `null` while not yet known. */
  value?: DesignMode | null;
  /** Product page only: makes the selection local instead of the cart's. */
  onChange?: (mode: DesignMode) => void;
}) {
  const t = useTranslations("designMode");
  const cart = useCart();
  const local = onChange !== undefined;
  const designMode: DesignMode | null = local ? (value ?? null) : cart.designMode;
  const setDesignMode = onChange ?? cart.setDesignMode;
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

  function choose(mode: DesignMode) {
    if (mode !== designMode) setDesignMode(mode);
    collapse();
  }

  // Cart only: fold the picker back to the one-line summary.
  function collapse() {
    if (!compact) return;
    refocusEdit.current = true;
    setEditing(false);
  }

  const name = `${idPrefix}-design-mode`;
  const legendId = `${idPrefix}-design-mode-legend`;

  if (compact && !editing) {
    const mode = cart.designMode;
    return (
      <section aria-labelledby={legendId}>
        <BuyLabel id={legendId}>{t("label")}</BuyLabel>
        <DesignSummary>
          {mode === "preview" ? <ChatIcon /> : <StudioCheckIcon />}
          <DesignOptionBody>
            <DesignOptionTitle>{t(`${mode}.title`)}</DesignOptionTitle>
            <DesignOptionText>{t(`${mode}.summary`)}</DesignOptionText>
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
            // Re-picking the current option fires no change event; in the
            // cart it still folds the picker back to the summary.
            onClick={() => mode === designMode && collapse()}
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
  );
}

/** An Add to Cart confirmation for the order's design experience. */
export type DesignModeConfirmation =
  | { kind: "new"; mode: DesignMode }
  | { kind: "change"; mode: DesignMode; cartMode: DesignMode };

/**
 * The Add to Cart confirmation for the order-level design experience, shown
 * by the product page when adding would set or change the whole order's
 * choice:
 *
 *  - `kind="new"`: the cart is empty, so `mode` becomes the order's design
 *    experience;
 *  - `kind="change"`: the cart holds items set to `cartMode`, and adding this
 *    piece with `mode` switches all of them.
 *
 * Confirm adds the item (the caller applies `mode` to the cart); cancel,
 * Escape included, adds nothing and leaves the cart unchanged.
 */
export function DesignModeConfirmDialog({
  idPrefix,
  pending,
  onConfirm,
  onCancel,
}: {
  idPrefix: string;
  /** What to confirm, or `null` while closed. */
  pending: DesignModeConfirmation | null;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const t = useTranslations("designMode");
  const dialogRef = useRef<HTMLDialogElement>(null);
  const open = pending !== null;

  // Drive the native <dialog> from state: showModal() gives us the backdrop,
  // focus containment and Escape handling.
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal?.();
      // showModal() focuses the first focusable control (the close button),
      // which draws a focus ring on it. Start on the title instead, so screen
      // readers announce it and Tab still reaches every button.
      dialog.querySelector<HTMLElement>("h2")?.focus();
    }
    if (!open && dialog.open) dialog.close?.();
  }, [open]);

  const titleId = `${idPrefix}-design-mode-dialog-title`;
  const mode = pending?.mode ?? "preview";
  const kind = pending?.kind ?? "new";
  const modeName = t(`${mode}.title`);
  const strong = (c: React.ReactNode) => <strong>{c}</strong>;

  return (
    <DesignDialog
      ref={dialogRef}
      aria-labelledby={titleId}
      // Escape lands here too: treat any close while still pending as cancel.
      onClose={() => {
        if (open) onCancel();
      }}
    >
      <DesignDialogClose
        type="button"
        aria-label={t("confirm.close")}
        onClick={onCancel}
      >
        <CloseIcon />
      </DesignDialogClose>
      <h2 id={titleId} tabIndex={-1}>
        {kind === "change"
          ? t("confirm.change.title", { mode: modeName })
          : modeName}
      </h2>
      <DesignDialogLead>{t(`confirm.lead.${mode}`)}</DesignDialogLead>
      <DesignDialogList>
        {(["one", "two"] as const).map((point) => (
          <li key={point}>
            <CheckIcon />
            {t(`confirm.points.${mode}.${point}`)}
          </li>
        ))}
      </DesignDialogList>
      <DesignDialogScope>
        <BagIcon />
        <span>
          {kind === "change"
            ? t.rich(`confirm.change.scope.${mode}`, { strong })
            : t("confirm.new.scope")}
        </span>
      </DesignDialogScope>
      <DesignDialogActions>
        <Button type="button" variant="ghost" size="lg" onClick={onCancel}>
          {t("confirm.cancel")}
        </Button>
        <Button type="button" variant="primary" size="lg" onClick={onConfirm}>
          {t(`confirm.${kind}.confirm`)}
        </Button>
      </DesignDialogActions>
      <DesignDialogFootnote>{t(`confirm.${kind}.note`)}</DesignDialogFootnote>
    </DesignDialog>
  );
}

function CloseIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M6 6l12 12M18 6L6 18"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M5 12.5l4.5 4.5L19 7.5"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

// Shopping bag: the scope is the whole order (the cart).
function BagIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M5.5 8h13l-1 12h-11l-1-12z"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path
        d="M9 10V7a3 3 0 016 0v3"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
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
