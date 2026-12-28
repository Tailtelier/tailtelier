"use client";

import { useEffect, useLayoutEffect, useRef, useState, useTransition } from "react";
import { createPortal } from "react-dom";
import { keyframes } from "@emotion/react";
import styled from "@emotion/styled";
import { useLocale, useTranslations } from "next-intl";
import { usePathname, useRouter } from "@/i18n/navigation";
import { routing, type Locale } from "@/i18n/routing";

const token = {
  ink: "#2b2620",
  inkSoft: "#6b6256",
  line: "#e6ddcf",
  bgSoft: "#fffdf9",
  card: "#ffffff",
  hover: "#f4efe6",
  shadow: "0 18px 40px -18px rgba(43, 38, 32, 0.4)",
  serif: "var(--font-fraunces), Georgia, serif",
  sans: "var(--font-inter), system-ui, sans-serif",
};

const Root = styled.div`
  position: relative;
  display: inline-flex;
`;

// Compact ghost trigger: a small rounded-rectangle flag + the uppercased
// language code (EN / ES / ZH), muted by default and darkening on hover. No
// chevron — the flag itself signals it's a language picker.
const Trigger = styled.button`
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 6px 8px;
  background: none;
  border: 0;
  border-radius: 8px;
  cursor: pointer;
  font-family: ${token.sans};
  font-size: 0.75rem;
  font-weight: 500;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: ${token.inkSoft};
  transition: color 0.15s ease, background 0.15s ease;

  &:hover {
    color: ${token.ink};
    background: ${token.hover};
  }

  &:focus-visible {
    outline: 2px solid #b08d57;
    outline-offset: 2px;
  }

  &:disabled {
    cursor: progress;
  }
`;

// Open/close transitions for the panel, mirroring the shadcn/Radix dropdown:
// fade + zoom from 95% + an 8px slide down from the top, played in reverse on
// close. The panel is right-aligned, so it grows from its top-right corner.
const menuIn = keyframes`
  from {
    opacity: 0;
    transform: translateY(-8px) scale(0.95);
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
    transform: translateY(-8px) scale(0.95);
  }
`;

// The dropdown panel: a white rounded card listing every locale as a small
// flag + native name, with a check on the active one. Anchors to the trigger's
// right edge by default (desktop bar, where the switcher sits at the right) or
// to its left edge when `$align="left"` — used inside the mobile menu, where the
// switcher sits at the left edge and a right-anchored panel would overflow off
// the left side of the viewport.
//
// With `$fixed` the panel is position: fixed and portaled to <body>, with its
// coordinates supplied as inline styles from the trigger's viewport rect. This
// lets it float over ancestors that clip absolutely-positioned children — the
// mobile menu's overflow: hidden height-animation wrapper and overflow-y: auto
// scroll body would otherwise cut the panel off.
const Menu = styled.ul<{ $align: "left" | "right"; $fixed: boolean }>`
  position: ${(p) => (p.$fixed ? "fixed" : "absolute")};
  ${(p) =>
    p.$fixed
      ? ""
      : `top: calc(100% + 4px); ${p.$align === "left" ? "left: 0;" : "right: 0;"}`}
  z-index: 100;
  list-style: none;
  min-width: 180px;
  padding: 6px;
  background: ${token.card};
  border: 1px solid ${token.line};
  border-radius: 12px;
  box-shadow: ${token.shadow};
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
  border-radius: 8px;
  cursor: pointer;
  text-align: left;
  font-family: ${token.serif};
  font-size: 1rem;
  color: ${token.ink};
  transition: background 0.15s ease;

  &:hover {
    background: ${token.hover};
  }

  &:focus-visible {
    outline: 2px solid #b08d57;
    outline-offset: -2px;
  }
`;

const OptLabel = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 10px;
`;

const OptName = styled.span`
  &[data-active="true"] {
    font-weight: 600;
  }
`;

const Check = styled.svg`
  width: 16px;
  height: 16px;
  color: ${token.ink};
  flex-shrink: 0;
`;

// Small rounded-rectangle flag — the flag SVG fills a ~20×14 rounded box with a
// hairline border and a soft shadow, matching the storefront language picker.
const FlagBadge = styled.span`
  display: inline-block;
  width: 20px;
  height: 14px;
  flex-shrink: 0;
  border-radius: 3px;
  overflow: hidden;
  box-shadow: inset 0 0 0 1px rgba(43, 38, 32, 0.12), 0 1px 2px rgba(43, 38, 32, 0.15);

  svg {
    display: block;
    width: 100%;
    height: 100%;
  }
`;

// United States — English.
function UsFlag() {
  const stripes = [1, 3, 5, 7, 9, 11].map((i) => (
    <rect key={i} y={(16 / 13) * i} width="24" height={16 / 13} fill="#fff" />
  ));
  const stars: React.ReactNode[] = [];
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 4; col++) {
      stars.push(
        <circle
          key={`${row}-${col}`}
          cx={1.4 + col * 2.4}
          cy={1.4 + row * 2.5}
          r="0.5"
          fill="#fff"
        />
      );
    }
  }
  return (
    <svg viewBox="0 0 24 16" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="24" height="16" fill="#b22234" />
      {stripes}
      <rect width="10.5" height={(16 / 13) * 7} fill="#3c3b6e" />
      {stars}
    </svg>
  );
}

// Spain — Spanish.
function EsFlag() {
  return (
    <svg viewBox="0 0 24 16" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="24" height="16" fill="#c60b1e" />
      <rect y="4" width="24" height="8" fill="#ffc400" />
    </svg>
  );
}

// Taiwan — Traditional Chinese.
function TwFlag() {
  return (
    <svg viewBox="0 0 24 16" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="24" height="16" fill="#fe0000" />
      <rect width="12" height="8" fill="#000095" />
      <circle cx="6" cy="4" r="2.5" fill="#fff" />
      <circle cx="6" cy="4" r="1.7" fill="#000095" />
      <circle cx="6" cy="4" r="0.95" fill="#fff" />
    </svg>
  );
}

const FLAGS: Record<Locale, () => React.ReactElement> = {
  en: UsFlag,
  es: EsFlag,
  "zh-TW": TwFlag,
};

function Flag({ locale }: { locale: Locale }) {
  const FlagSvg = FLAGS[locale];
  return (
    <FlagBadge>
      <FlagSvg />
    </FlagBadge>
  );
}

// Short code shown next to the flag in the trigger (EN / ES / ZH).
function shortCode(locale: Locale) {
  return locale.split("-")[0].toUpperCase();
}

/**
 * Language picker: a flag + code trigger that opens a dropdown of locales.
 * Switches locale in place by re-navigating to the current pathname (which
 * next-intl returns locale-stripped) plus its query string, so it works on dynamic routes like
 * /shop/[slug] and /orders/[id] without needing the slug/id.
 */
export function LocaleSwitcher({
  className,
  align = "right",
  portal = false,
}: {
  className?: string;
  align?: "left" | "right";
  /**
   * Render the dropdown in a portal on <body> with fixed positioning. Use when
   * the switcher sits inside a container whose `overflow` would clip an
   * absolutely-positioned panel (e.g. the mobile menu).
   */
  portal?: boolean;
}) {
  const t = useTranslations("localeSwitcher");
  const locale = useLocale() as Locale;
  const router = useRouter();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  // `mounted` keeps the panel in the DOM through its close animation so the
  // exit transition (fade + zoom out) can play before it unmounts.
  const [mounted, setMounted] = useState(false);
  const [isPending, startTransition] = useTransition();
  const rootRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLUListElement>(null);
  // Viewport coordinates for the portaled (fixed) panel, derived from the
  // trigger's bounding rect. Null until first measured.
  const [pos, setPos] = useState<React.CSSProperties | null>(null);

  // Mount on open; on close, keep mounted briefly so the exit animation runs,
  // then unmount. The timeout also covers reduced-motion (no animationend).
  useEffect(() => {
    if (open) {
      setMounted(true);
      return;
    }
    const id = setTimeout(() => setMounted(false), 160);
    return () => clearTimeout(id);
  }, [open]);

  // Keep the fixed panel glued to the trigger: measure before paint on open,
  // then re-measure on any scroll (capture catches scrolling containers like
  // the mobile menu body) or resize while it's up.
  useLayoutEffect(() => {
    if (!portal || !mounted) return;
    function update() {
      const rect = rootRef.current?.getBoundingClientRect();
      if (!rect) return;
      setPos(
        align === "left"
          ? { top: rect.bottom + 4, left: rect.left }
          : { top: rect.bottom + 4, right: window.innerWidth - rect.right }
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

  // Close the menu on outside click or Escape. The panel may be portaled out
  // of the root, so a click inside it must be checked separately.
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

  // In portal mode the panel mounts on <body>, escaping any overflow-clipping
  // ancestor; otherwise it stays inline, anchored to the relative root.
  const renderMenu = (node: React.ReactElement) =>
    portal ? createPortal(node, document.body) : node;

  function select(next: Locale) {
    setOpen(false);
    if (next === locale) return;
    // Carry the query string across the switch. `pathname` is locale-stripped
    // and query-less, so without this pages driven by search params (e.g. the
    // checkout success page's `?session_id=`) lose their state on a switch.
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
        <Flag locale={locale} />
        <span>{shortCode(locale)}</span>
      </Trigger>

      {mounted && renderMenu(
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
                <OptLabel>
                  <Flag locale={loc} />
                  <OptName data-active={loc === locale}>{t(loc)}</OptName>
                </OptLabel>
                {loc === locale && (
                  <Check
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.4"
                    aria-hidden="true"
                  >
                    <path
                      d="M5 13l4 4L19 7"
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
