import type { ReactElement, ReactNode } from "react";
import { render } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { CartProvider } from "@/components/context/CartContext";
import { AtelierShowcaseProvider } from "@/components/context/AtelierShowcaseContext";
import { routing } from "@/i18n/routing";
import enMessages from "@/messages/en.json";

// Shared test render that wires up the providers component tests need:
// next-intl's message context (so `useTranslations` resolves), cart context,
// and the shared atelier metal showcase context. Defaults to English messages.
export function renderWithProviders(
  ui: ReactElement,
  { locale = routing.defaultLocale }: { locale?: string } = {}
) {
  return render(
    <NextIntlClientProvider locale={locale} messages={enMessages}>
      <CartProvider>
        <AtelierShowcaseProvider>{ui}</AtelierShowcaseProvider>
      </CartProvider>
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
      <CartProvider>
        <AtelierShowcaseProvider>{children}</AtelierShowcaseProvider>
      </CartProvider>
    </NextIntlClientProvider>
  );
}
