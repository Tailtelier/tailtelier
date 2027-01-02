"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useTranslations } from "next-intl";
import styled from "@emotion/styled";
import { CloseIcon } from "@/components/ui/Icons";
import { salon } from "./salonTokens";

const STORAGE_KEY = "tt-preview-notice-dismissed";

const mobile = "@media (max-width: 720px)";

// Unobtrusive bottom hairline bar: sits cleanly at the viewport foot so it
// never occludes the hero velvet presentation tray or mobile section headings.
const NoticeBar = styled.aside`
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 60;
  background: rgba(255, 253, 249, 0.94);
  backdrop-filter: blur(12px);
  border-top: 1px solid ${salon.line};
  box-shadow: 0 -8px 24px -16px rgba(43, 38, 32, 0.16);
  padding: 8px 28px;

  ${mobile} {
    padding: 8px 14px;
  }
`;

const Inner = styled.div`
  max-width: min(1320px, 100%);
  margin: 0 auto;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;

  ${mobile} {
    gap: 10px;
  }
`;

const Copy = styled.div`
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
  flex: 1 1 auto;

  ${mobile} {
    align-items: center;
  }
`;

const CopyText = styled.p`
  margin: 0;
  min-width: 0;
  color: ${salon.inkSoft};
  font-family: ${salon.sans};
  font-size: 0.76rem;
  line-height: 1.44;
  white-space: normal;

  strong {
    font-family: ${salon.sans};
    font-size: 0.77rem;
    font-weight: 600;
    color: ${salon.ink};
    white-space: nowrap;
  }

  ${mobile} {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;

    strong {
      font-size: 0.72rem;
    }
  }
`;

const CopySep = styled.span`
  display: inline-block;
  margin: 0 7px;
  color: ${salon.lineStrong};

  ${mobile} {
    display: none;
  }
`;

const CopyBody = styled.span`
  ${mobile} {
    position: absolute;
    width: 1px;
    height: 1px;
    padding: 0;
    margin: -1px;
    overflow: hidden;
    clip: rect(0, 0, 0, 0);
    white-space: nowrap;
    border: 0;
  }
`;

const Dot = styled.span`
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: ${salon.gold};
  flex-shrink: 0;
`;

const Controls = styled.div`
  display: inline-flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
`;

const DismissBtn = styled.button`
  border: 1px solid rgba(176, 141, 87, 0.36);
  border-radius: 999px;
  background: rgba(176, 141, 87, 0.12);
  color: ${salon.accent};
  font-family: ${salon.sans};
  font-size: 0.72rem;
  font-weight: 600;
  padding: 4px 11px;
  cursor: pointer;
  white-space: nowrap;
  transition: background 0.15s ease, color 0.15s ease, border-color 0.15s ease;

  &:hover {
    background: ${salon.btnBg};
    color: ${salon.btnInk};
    border-color: ${salon.btnBg};
  }

  &:focus-visible {
    outline: 2px solid ${salon.accent};
    outline-offset: 2px;
  }
`;

const CloseButton = styled.button`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  border-radius: 4px;
  background: none;
  border: 0;
  color: ${salon.inkMuted};
  cursor: pointer;
  transition: color 0.15s ease, background 0.15s ease;

  &:hover {
    color: ${salon.ink};
    background: ${salon.bgHover};
  }

  &:focus-visible {
    outline: 2px solid ${salon.accent};
    outline-offset: 2px;
  }
`;

export function PreviewNotice() {
  const t = useTranslations("previewNotice");
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    try {
      if (window.sessionStorage.getItem(STORAGE_KEY) !== "1") setOpen(true);
    } catch {
      setOpen(true);
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  function close() {
    try {
      window.sessionStorage.setItem(STORAGE_KEY, "1");
    } catch {
      // Ignore storage errors in private browsing.
    }
    setOpen(false);
  }

  if (!mounted || !open) return null;

  return createPortal(
    <NoticeBar role="region" aria-labelledby="preview-notice-title">
      <Inner>
        <Copy>
          <Dot aria-hidden="true" />
          <CopyText>
            <strong id="preview-notice-title">{t("title")}</strong>
            <CopySep aria-hidden="true">·</CopySep>
            <CopyBody>{t("body")}</CopyBody>
          </CopyText>
        </Copy>
        <Controls>
          <DismissBtn type="button" onClick={close}>
            {t("dismiss")}
          </DismissBtn>
          <CloseButton type="button" onClick={close} aria-label={t("close")}>
            <CloseIcon size={13} />
          </CloseButton>
        </Controls>
      </Inner>
    </NoticeBar>,
    document.body
  );
}
