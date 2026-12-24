import type { ReactElement, ReactNode } from "react";
import { render } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { CartProvider } from "@/components/context/CartContext";
import { routing } from "@/i18n/routing";
import enMessages from "@/messages/en.json";

// Shared test render that wires up the two providers component tests need:
// next-intl's message context (so `useTranslations` resolves) and the cart
// context. Defaults to English messages, so existing copy assertions keep
// matching after strings move into the `en.json` catalog.
export function renderWithProviders(
  ui: ReactElement,
  { locale = routing.defaultLocale }: { locale?: string } = {}
) {
  return render(
    <NextIntlClientProvider locale={locale} messages={enMessages}>
      <CartProvider>{ui}</CartProvider>
    </NextIntlClientProvider>
  );
}

// Wrapper variant for renderHook and manual composition.
export function IntlCartWrapper({ children }: { children: ReactNode }) {
  return (
    <NextIntlClientProvider
      locale={routing.defaultLocale}
      messages={enMessages}
    >
      <CartProvider>{children}</CartProvider>
    </NextIntlClientProvider>
  );
}
