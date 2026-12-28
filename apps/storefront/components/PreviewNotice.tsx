"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import styled from "@emotion/styled";
import { usePathname } from "@/i18n/navigation";
import { CloseIcon } from "@/components/ui/Icons";
import { salon } from "./salonTokens";

const STORAGE_KEY = "tt-preview-notice-dismissed";

const mobile = "@media (max-width: 720px)";

// Inline studio band in normal document flow: renders below the hero fold on
// the homepage and directly beneath the header on inner routes so it never
// occludes the hero collection cue or detaches over lower sections.
const NoticeBar = styled.aside`
  position: relative;
  z-index: 10;
  background: ${salon.bgDeep};
  border-top: 1px solid ${salon.line};
  border-bottom: 1px solid ${salon.line};
  padding: 11px 28px;

  ${mobile} {
    padding: 12px 18px;
  }
`;

const Inner = styled.div`
  max-width: ${salon.maxw};
  margin: 0 auto;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;

  ${mobile} {
    flex-direction: column;
    align-items: flex-start;
    gap: 10px;
  }
`;

const Copy = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 4px 12px;
  min-width: 0;
  flex: 1;

  p {
    margin: 0;
    color: ${salon.inkSoft};
    font-family: ${salon.sans};
    font-size: 0.8rem;
    line-height: 1.48;
  }

  ${mobile} {
    gap: 4px 8px;

    p {
      font-size: 0.78rem;
      line-height: 1.45;
    }
  }
`;

const TitleRow = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;

  strong {
    font-family: ${salon.sans};
    font-size: 0.8rem;
    font-weight: 600;
    color: #f2e5d3;
    white-space: nowrap;
  }
`;

const Dot = styled.span`
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: ${salon.seal};
  flex-shrink: 0;
`;

const Controls = styled.div`
  display: inline-flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;

  ${mobile} {
    width: 100%;
    justify-content: space-between;
  }
`;

const DismissBtn = styled.button`
  border: 1px solid ${salon.lineStrong};
  border-radius: 6px;
  background: rgba(206, 158, 86, 0.14);
  color: ${salon.accent};
  font-family: ${salon.sans};
  font-size: 0.74rem;
  font-weight: 600;
  padding: 5px 12px;
  cursor: pointer;
  white-space: nowrap;
  transition: background 0.15s ease, color 0.15s ease, border-color 0.15s ease;

  &:hover {
    background: ${salon.accent};
    color: ${salon.accentInk};
    border-color: ${salon.accent};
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
  width: 26px;
  height: 26px;
  border-radius: 4px;
  background: none;
  border: 0;
  color: ${salon.inkMuted};
  cursor: pointer;
  transition: color 0.15s ease, background 0.15s ease;

  &:hover {
    color: ${salon.ink};
    background: rgba(230, 217, 195, 0.1);
  }

  &:focus-visible {
    outline: 2px solid ${salon.accent};
    outline-offset: 2px;
  }
`;

export function PreviewNotice({
  placement = "subpages",
}: {
  placement?: "home" | "subpages";
}) {
  const t = useTranslations("previewNotice");
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  const isHome = pathname === "/";
  const shouldShowForRoute = placement === "home" ? isHome : !isHome;

  useEffect(() => {
    setMounted(true);
    try {
      if (window.sessionStorage.getItem(STORAGE_KEY) !== "1") setOpen(true);
    } catch {
      setOpen(true);
    }
  }, []);

  useEffect(() => {
    if (!open || !shouldShowForRoute) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, shouldShowForRoute]);

  function close() {
    try {
      window.sessionStorage.setItem(STORAGE_KEY, "1");
    } catch {
      // Ignore storage errors in private browsing.
    }
    setOpen(false);
  }

  if (!mounted || !open || !shouldShowForRoute) return null;

  return (
    <NoticeBar role="region" aria-labelledby="preview-notice-title">
      <Inner>
        <Copy>
          <TitleRow>
            <Dot aria-hidden="true" />
            <strong id="preview-notice-title">{t("title")}</strong>
          </TitleRow>
          <p>{t("body")}</p>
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
    </NoticeBar>
  );
}
