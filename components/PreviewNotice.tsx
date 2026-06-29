"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useTranslations } from "next-intl";
import styled from "@emotion/styled";

import { Button } from "@/components/ui/Button";

/**
 * A dismissible "this site is still in preview" overlay shown until the store
 * goes live. It is intentionally not wired to any service — it just informs
 * visitors the storefront isn't taking real orders yet and lets them close it.
 *
 * The dismissal is remembered in sessionStorage, so it appears once per
 * browsing session — closing it hides it for the rest of the session, but a
 * new session (new tab/window, or after the browser is closed) shows it again.
 * Delete this component and its <PreviewNotice /> mount when the site launches.
 *
 * Rendered through a portal into <body> so the fixed backdrop is positioned
 * against the viewport rather than any transformed ancestor (see CartDrawer).
 */
const STORAGE_KEY = "tt-preview-notice-dismissed";

const Backdrop = styled.div`
  position: fixed;
  inset: 0;
  z-index: 80;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
  background: rgba(43, 38, 32, 0.55);
  backdrop-filter: blur(2px);
`;

const Dialog = styled.div`
  position: relative;
  width: min(440px, 100%);
  background: var(--bg-soft);
  border: 1px solid var(--line);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow);
  padding: 40px 32px 32px;
  text-align: center;

  h2 {
    font-family: var(--serif);
    font-size: 1.5rem;
    font-weight: 600;
    margin-bottom: 12px;
  }

  p {
    color: var(--ink-soft);
    font-size: 0.98rem;
    line-height: 1.6;
    margin-bottom: 24px;
  }
`;

const CloseButton = styled.button`
  position: absolute;
  top: 14px;
  right: 14px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  border-radius: 50%;
  background: none;
  border: 1px solid var(--line);
  color: var(--ink);
  cursor: pointer;
  transition: border-color 0.15s, color 0.15s;

  &:hover {
    border-color: var(--ink);
    color: var(--gold-deep);
  }
`;

const Eyebrow = styled.p`
  font-family: var(--sans);
  font-size: 0.72rem;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  color: var(--gold-deep);
  margin-bottom: 14px;
`;

export function PreviewNotice() {
  const t = useTranslations("PreviewNotice");
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  // Decide visibility on the client only — reading sessionStorage during render
  // would mismatch the server-rendered markup. Defaulting to closed means no
  // flash for visitors who have already dismissed it this session.
  useEffect(() => {
    setMounted(true);
    try {
      if (window.sessionStorage.getItem(STORAGE_KEY) !== "1") setOpen(true);
    } catch {
      // sessionStorage can throw (private mode, blocked cookies) — show anyway.
      setOpen(true);
    }
  }, []);

  // Close on Escape and lock background scroll while open.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    document.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  function close() {
    try {
      window.sessionStorage.setItem(STORAGE_KEY, "1");
    } catch {
      // Ignore — worst case the notice reappears on the next navigation.
    }
    setOpen(false);
  }

  if (!mounted || !open) return null;

  return createPortal(
    <Backdrop onClick={close} aria-hidden="false">
      <Dialog
        role="dialog"
        aria-modal="true"
        aria-labelledby="preview-notice-title"
        onClick={(e) => e.stopPropagation()}
      >
        <CloseButton onClick={close} aria-label={t("close")}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path
              d="M6 6l12 12M18 6L6 18"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
          </svg>
        </CloseButton>
        <Eyebrow>{t("eyebrow")}</Eyebrow>
        <h2 id="preview-notice-title">{t("title")}</h2>
        <p>{t("body")}</p>
        <Button variant="primary" size="lg" onClick={close}>
          {t("dismiss")}
        </Button>
      </Dialog>
    </Backdrop>,
    document.body
  );
}
