"use client";

import { useTransition } from "react";
import styled from "@emotion/styled";
import { useLocale, useTranslations } from "next-intl";
import { usePathname, useRouter } from "@/i18n/navigation";
import { routing, type Locale } from "@/i18n/routing";

const token = {
  ink: "#2b2620",
  line: "#e6ddcf",
};

const Group = styled.div`
  display: inline-flex;
  align-items: center;
  gap: 5px;
  flex-shrink: 0;
`;

// Each locale is a small country-flag button. The active flag is fully opaque
// with a ring; the others are dimmed until hovered. Flags are inline SVG so they
// render identically on every OS/browser (unlike flag emoji, which fall back to
// letters on Windows).
const FlagButton = styled.button`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 26px;
  height: 18px;
  padding: 0;
  border-radius: 4px;
  overflow: hidden;
  cursor: pointer;
  background: none;
  border: 1px solid ${token.line};
  opacity: 0.5;
  transition: opacity 0.15s ease, border-color 0.15s ease, transform 0.15s ease,
    box-shadow 0.15s ease;

  svg {
    display: block;
    width: 100%;
    height: 100%;
  }

  &:hover {
    opacity: 1;
    transform: translateY(-1px);
  }

  &[aria-current="true"] {
    opacity: 1;
    border-color: ${token.ink};
    box-shadow: 0 0 0 1px ${token.ink};
    cursor: default;
  }

  &:disabled {
    cursor: progress;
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
    <svg viewBox="0 0 24 16" preserveAspectRatio="none" aria-hidden="true">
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
    <svg viewBox="0 0 24 16" preserveAspectRatio="none" aria-hidden="true">
      <rect width="24" height="16" fill="#c60b1e" />
      <rect y="4" width="24" height="8" fill="#ffc400" />
    </svg>
  );
}

// Taiwan — Traditional Chinese.
function TwFlag() {
  return (
    <svg viewBox="0 0 24 16" preserveAspectRatio="none" aria-hidden="true">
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

/**
 * Language picker rendered as country-flag buttons. Switches locale in place by
 * re-navigating to the current pathname (which next-intl returns locale-
 * stripped) under the chosen locale — so it works on dynamic routes like
 * /shop/[slug] and /orders/[id] without needing to know the slug/id. The flag
 * label exposes the language name to assistive tech.
 */
export function LocaleSwitcher({ className }: { className?: string }) {
  const t = useTranslations("LocaleSwitcher");
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();
  const [isPending, startTransition] = useTransition();

  function select(next: Locale) {
    if (next === locale) return;
    startTransition(() => {
      router.replace(pathname, { locale: next });
    });
  }

  return (
    <Group className={className} role="group" aria-label={t("label")}>
      {routing.locales.map((loc) => {
        const Flag = FLAGS[loc];
        const active = loc === locale;
        return (
          <FlagButton
            key={loc}
            type="button"
            aria-label={t(loc)}
            aria-current={active}
            disabled={isPending}
            onClick={() => select(loc)}
          >
            <Flag />
          </FlagButton>
        );
      })}
    </Group>
  );
}
