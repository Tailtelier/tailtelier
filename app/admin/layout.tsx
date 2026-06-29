import type { Metadata } from "next";
import { NextIntlClientProvider } from "next-intl";
import "../globals.css";
import { fontVariables } from "@/app/fonts";
import { EmotionRegistry } from "@/components/context/EmotionRegistry";
import { AdminMain } from "@/components/admin/ui";
import enMessages from "@/messages/en.json";

// The admin portal is a self-contained root layout: it owns its own
// <html>/<body>, fonts, and EmotionRegistry. It deliberately sits OUTSIDE the
// localized `[locale]` segment — the studio is English-only and excluded from
// i18n routing, so it never carries a locale prefix (see middleware.ts).
//
// Because it lives outside `[locale]`, the request-scoped next-intl provider set
// up there isn't in scope here. Shared UI still calls `useTranslations` (e.g.
// OrderStatusBadge), so we mount our own NextIntlClientProvider pinned to the
// English catalog — matching the English-only studio — rather than threading a
// locale through the admin tree.
//
// Keep the admin portal out of search engines. Access is already gated by
// middleware; this is belt-and-braces for any leaked link.
export const metadata: Metadata = {
  title: "Studio admin",
  robots: { index: false, follow: false },
};

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={fontVariables}>
      <body>
        <EmotionRegistry>
          <NextIntlClientProvider locale="en" messages={enMessages}>
            <AdminMain>{children}</AdminMain>
          </NextIntlClientProvider>
        </EmotionRegistry>
      </body>
    </html>
  );
}
