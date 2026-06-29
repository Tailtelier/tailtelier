"use client";

import { useEffect, useRef, useState, useTransition } from "react";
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

// Compact trigger: a circular flag + the uppercased language code (EN / ES /
// ZH) with a small chevron, mirroring the storefront language picker pattern.
const Trigger = styled.button`
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 6px 8px;
  background: none;
  border: 0;
  border-radius: 999px;
  cursor: pointer;
  font-family: ${token.sans};
  font-size: 0.9rem;
  font-weight: 600;
  letter-spacing: 0.02em;
  color: ${token.inkSoft};
  transition: color 0.15s ease;

  &:hover {
    color: ${token.ink};
  }

  &:disabled {
    cursor: progress;
  }
`;

const Chevron = styled.svg`
  width: 12px;
  height: 12px;
  transition: transform 0.2s ease;

  &[data-open="true"] {
    transform: rotate(180deg);
  }
`;

// Entrance animation for the panel: a quick fade + lift-and-scale from the
// top-left, so it reads as growing out of the trigger.
const menuIn = keyframes`
  from {
    opacity: 0;
    transform: translateY(-6px) scale(0.96);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
`;

// Each row settles in slightly after the panel, with a small per-row stagger
// applied inline so the list cascades into view.
const optionIn = keyframes`
  from {
    opacity: 0;
    transform: translateY(4px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
`;

// The dropdown panel: a white rounded card listing every locale as a circular
// flag + native name, with a check on the active one.
const Menu = styled.ul`
  position: absolute;
  top: calc(100% + 10px);
  left: 0;
  z-index: 100;
  list-style: none;
  min-width: 210px;
  padding: 8px;
  background: ${token.card};
  border: 1px solid ${token.line};
  border-radius: 16px;
  box-shadow: ${token.shadow};
  transform-origin: top left;
  animation: ${menuIn} 0.18s cubic-bezier(0.16, 1, 0.3, 1);

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;

const Option = styled.button`
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
  padding: 10px 12px;
  background: none;
  border: 0;
  border-radius: 10px;
  cursor: pointer;
  text-align: left;
  font-family: ${token.serif};
  font-size: 1.05rem;
  color: ${token.ink};
  transition: background 0.15s ease;
  animation: ${optionIn} 0.22s ease both;

  &:hover {
    background: ${token.hover};
  }

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;

const OptName = styled.span`
  flex: 1;
`;

const Check = styled.svg`
  width: 18px;
  height: 18px;
  color: ${token.ink};
  flex-shrink: 0;
`;

// Circular flag — the rectangular flag SVG is cropped to a circle via a round,
// overflow-hidden container; the SVG uses `slice` so it covers the circle.
const FlagCircle = styled.span`
  display: inline-block;
  width: 22px;
  height: 22px;
  flex-shrink: 0;
  border-radius: 50%;
  overflow: hidden;
  box-shadow: inset 0 0 0 1px rgba(43, 38, 32, 0.12);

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

function CircleFlag({ locale }: { locale: Locale }) {
  const Flag = FLAGS[locale];
  return (
    <FlagCircle>
      <Flag />
    </FlagCircle>
  );
}

// Short code shown next to the flag in the trigger (EN / ES / ZH).
function shortCode(locale: Locale) {
  return locale.split("-")[0].toUpperCase();
}

/**
 * Language picker: a flag + code trigger that opens a dropdown of locales.
 * Switches locale in place by re-navigating to the current pathname (which
 * next-intl returns locale-stripped), so it works on dynamic routes like
 * /shop/[slug] and /orders/[id] without needing the slug/id.
 */
export function LocaleSwitcher({ className }: { className?: string }) {
  const t = useTranslations("LocaleSwitcher");
  const locale = useLocale() as Locale;
  const router = useRouter();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const rootRef = useRef<HTMLDivElement>(null);

  // Close the menu on outside click or Escape.
  useEffect(() => {
    if (!open) return;
    function onPointerDown(e: MouseEvent) {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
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

  function select(next: Locale) {
    setOpen(false);
    if (next === locale) return;
    startTransition(() => {
      router.replace(pathname, { locale: next });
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
        <CircleFlag locale={locale} />
        <span>{shortCode(locale)}</span>
        <Chevron
          data-open={open}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          aria-hidden="true"
        >
          <path d="M6 9l6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
        </Chevron>
      </Trigger>

      {open && (
        <Menu role="listbox" aria-label={t("label")}>
          {routing.locales.map((loc, i) => (
            <li key={loc}>
              <Option
                type="button"
                role="option"
                aria-selected={loc === locale}
                onClick={() => select(loc)}
                style={{ animationDelay: `${0.04 + i * 0.04}s` }}
              >
                <CircleFlag locale={loc} />
                <OptName>{t(loc)}</OptName>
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
