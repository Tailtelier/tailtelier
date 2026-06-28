import type { Metadata } from "next";
import "../globals.css";
import { fontVariables } from "@/app/fonts";
import { EmotionRegistry } from "@/components/context/EmotionRegistry";
import { AdminMain } from "@/components/admin/ui";

// The admin portal is a self-contained root layout: it owns its own
// <html>/<body>, fonts, and EmotionRegistry. It deliberately sits OUTSIDE the
// localized `[locale]` segment — the studio is English-only and excluded from
// i18n routing, so it never carries a locale prefix (see middleware.ts).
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
          <AdminMain>{children}</AdminMain>
        </EmotionRegistry>
      </body>
    </html>
  );
}
