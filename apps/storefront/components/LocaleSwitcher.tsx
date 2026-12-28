"use client";

import { useEffect, useLayoutEffect, useRef, useState, useTransition } from "react";
import { createPortal } from "react-dom";
import { keyframes } from "@emotion/react";
import styled from "@emotion/styled";
import { useLocale, useTranslations } from "next-intl";
import { usePathname, useRouter } from "@/i18n/navigation";
import { routing, type Locale } from "@/i18n/routing";
import { salon } from "./salonTokens";

const Root = styled.div`
  position: relative;
  display: inline-flex;
`;

const Trigger = styled.button`
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 6px 8px;
  background: none;
  border: 0;
  border-radius: 6px;
  cursor: pointer;
  font-family: ${salon.sans};
  font-size: 0.78rem;
  font-weight: 500;
  letter-spacing: 0.04em;
  color: ${salon.inkMuted};
  transition: color 0.15s ease, background 0.15s ease;

  &:hover {
    color: ${salon.ink};
    background: rgba(230, 217, 195, 0.08);
  }

  &:focus-visible {
    outline: 2px solid ${salon.accent};
    outline-offset: 2px;
  }

  &:disabled {
    cursor: progress;
  }
`;

const CodeSpan = styled("span", {
  shouldForwardProp: (prop) => prop !== "$active",
})<{ $active: boolean }>`
  color: ${(p) => (p.$active ? "#f2e5d3" : salon.inkMuted)};
  font-weight: ${(p) => (p.$active ? 600 : 400)};
`;

const Slash = styled.span`
  color: rgba(230, 217, 195, 0.28);
`;

const menuIn = keyframes`
  from {
    opacity: 0;
    transform: translateY(-6px) scale(0.97);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
`;

const menuOut = keyframes`
  from {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
  to {
    opacity: 0;
    transform: translateY(-6px) scale(0.97);
  }
`;

const Menu = styled("ul", {
  shouldForwardProp: (prop) => prop !== "$align" && prop !== "$fixed",
})<{ $align: "left" | "right"; $fixed: boolean }>`
  position: ${(p) => (p.$fixed ? "fixed" : "absolute")};
  ${(p) =>
    p.$fixed
      ? ""
      : `top: calc(100% + 6px); ${p.$align === "left" ? "left: 0;" : "right: 0;"}`}
  z-index: 100;
  list-style: none;
  min-width: 170px;
  padding: 6px;
  background: ${salon.bgSoft};
  border: 1px solid ${salon.lineStrong};
  border-radius: ${salon.radius};
  box-shadow: ${salon.shadow};
  transform-origin: top ${(p) => p.$align};
  animation: ${menuIn} 0.15s ease-out;

  &[data-state="closed"] {
    animation: ${menuOut} 0.15s ease-in forwards;
  }

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;

const Option = styled.button`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  width: 100%;
  padding: 9px 10px;
  background: none;
  border: 0;
  border-radius: ${salon.radiusSm};
  cursor: pointer;
  text-align: left;
  font-family: ${salon.sans};
  font-size: 0.9rem;
  color: ${salon.ink};
  transition: background 0.15s ease, color 0.15s ease;

  &:hover {
    background: ${salon.bgHover};
  }

  &:focus-visible {
    outline: 2px solid ${salon.accent};
    outline-offset: -2px;
  }
`;

const OptName = styled.span`
  &[data-active="true"] {
    font-weight: 600;
    color: ${salon.accent};
  }
`;

const Check = styled.svg`
  width: 15px;
  height: 15px;
  color: ${salon.accent};
  flex-shrink: 0;
`;

const SHORT_LABELS: Record<Locale, string> = {
  en: "EN",
  es: "ES",
  "zh-TW": "繁中",
};

/**
 * Language picker: renders inline `EN / ES / 繁中` code readout and opens a
 * listbox menu of locales while preserving query strings across navigation.
 */
export function LocaleSwitcher({
  className,
  align = "right",
  portal = false,
}: {
  className?: string;
  align?: "left" | "right";
  portal?: boolean;
}) {
  const t = useTranslations("localeSwitcher");
  const locale = useLocale() as Locale;
  const router = useRouter();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [isPending, startTransition] = useTransition();
  const rootRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLUListElement>(null);
  const [pos, setPos] = useState<React.CSSProperties | null>(null);

  useEffect(() => {
    if (open) {
      setMounted(true);
      return;
    }
    const id = setTimeout(() => setMounted(false), 160);
    return () => clearTimeout(id);
  }, [open]);

  useLayoutEffect(() => {
    if (!portal || !mounted) return;
    function update() {
      const rect = rootRef.current?.getBoundingClientRect();
      if (!rect) return;
      setPos(
        align === "left"
          ? { top: rect.bottom + 6, left: rect.left }
          : { top: rect.bottom + 6, right: window.innerWidth - rect.right }
      );
    }
    update();
    window.addEventListener("scroll", update, true);
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update, true);
      window.removeEventListener("resize", update);
    };
  }, [portal, mounted, align]);

  useEffect(() => {
    if (!open) return;
    function onPointerDown(e: MouseEvent) {
      const target = e.target as Node;
      if (rootRef.current?.contains(target)) return;
      if (menuRef.current?.contains(target)) return;
      setOpen(false);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const renderMenu = (node: React.ReactElement) =>
    portal ? createPortal(node, document.body) : node;

  function select(next: Locale) {
    setOpen(false);
    if (next === locale) return;
    const query: Record<string, string | string[]> = {};
    new URLSearchParams(window.location.search).forEach((value, key) => {
      const prev = query[key];
      query[key] =
        prev === undefined ? value : Array.isArray(prev) ? [...prev, value] : [prev, value];
    });
    startTransition(() => {
      router.replace({ pathname, query }, { locale: next });
    });
  }

  return (
    <Root ref={rootRef} className={className}>
      <Trigger
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={t("label")}
        disabled={isPending}
        onClick={() => setOpen((v) => !v)}
      >
        {routing.locales.map((loc, idx) => (
          <span key={loc} style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
            {idx > 0 && <Slash aria-hidden="true">/</Slash>}
            <CodeSpan $active={loc === locale}>{SHORT_LABELS[loc]}</CodeSpan>
          </span>
        ))}
      </Trigger>

      {mounted &&
        renderMenu(
          <Menu
            ref={menuRef}
            role="listbox"
            aria-label={t("label")}
            data-state={open ? "open" : "closed"}
            $align={align}
            $fixed={portal}
            style={portal ? pos ?? { visibility: "hidden" } : undefined}
          >
            {routing.locales.map((loc) => (
              <li key={loc}>
                <Option
                  type="button"
                  role="option"
                  aria-selected={loc === locale}
                  onClick={() => select(loc)}
                >
                  <OptName data-active={loc === locale}>{t(loc)}</OptName>
                  {loc === locale && (
                    <Check viewBox="0 0 24 24" fill="none" aria-hidden="true">
                      <path
                        d="M5 13l4 4L19 7"
                        stroke="currentColor"
                        strokeWidth="1.9"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </Check>
                  )}
                </Option>
              </li>
            ))}
          </Menu>
        )}
    </Root>
  );
}
