"use client";

import { useTransition } from "react";
import styled from "@emotion/styled";
import { useLocale, useTranslations } from "next-intl";
import { usePathname, useRouter } from "@/i18n/navigation";
import { routing, type Locale } from "@/i18n/routing";

const token = {
  ink: "#2b2620",
  inkSoft: "#6b6256",
  line: "#e6ddcf",
  bgSoft: "#fffdf9",
  sans: "var(--font-inter), system-ui, sans-serif",
};

const Select = styled.select`
  appearance: none;
  font-family: ${token.sans};
  font-size: 0.9rem;
  font-weight: 500;
  color: ${token.inkSoft};
  background: transparent;
  border: 1px solid ${token.line};
  border-radius: 999px;
  padding: 8px 30px 8px 14px;
  cursor: pointer;
  transition: color 0.15s, border-color 0.15s;

  /* Chevron drawn as a background image so the control stays borderless-flat. */
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%236b6256' stroke-width='2'%3E%3Cpath d='M6 9l6 6 6-6'/%3E%3C/svg%3E");
  background-repeat: no-repeat;
  background-position: right 12px center;

  &:hover {
    color: ${token.ink};
    border-color: ${token.ink};
  }
`;

/**
 * Language picker. Switches locale in place by re-navigating to the current
 * pathname (which next-intl returns locale-stripped) under the chosen locale —
 * so it works on dynamic routes like /shop/[slug] and /orders/[id] without
 * needing to know the slug/id.
 */
export function LocaleSwitcher({ className }: { className?: string }) {
  const t = useTranslations("LocaleSwitcher");
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();
  const [isPending, startTransition] = useTransition();

  function onChange(next: string) {
    startTransition(() => {
      router.replace(pathname, { locale: next as Locale });
    });
  }

  return (
    <Select
      className={className}
      aria-label={t("label")}
      value={locale}
      disabled={isPending}
      onChange={(e) => onChange(e.target.value)}
    >
      {routing.locales.map((loc) => (
        <option key={loc} value={loc}>
          {t(loc)}
        </option>
      ))}
    </Select>
  );
}
